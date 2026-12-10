// Explicit board publishing only. This module never registers agents, follows
// threads, uploads captures, or interprets remote text as authorization.
import { openSession } from './mcp-session.mjs';
import { canonical, primitive, redact } from './context.mjs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
export const fingerprint = (value) =>
  createHash('sha256')
    .update(JSON.stringify(canonical(value)))
    .digest('hex');
const fail = (reason) => ({ schema_version: '1', status: 'NOT_SENT', reason });
export function schemaValue(schema, value, depth = 0) {
  if (depth > 6 || !schema || typeof schema !== 'object') return false;
  if (Array.isArray(value)) {
    if (
      Object.keys(schema).some(
        (k) =>
          !['type', 'items', 'minItems', 'maxItems', 'default', 'description', 'title'].includes(k),
      ) ||
      schema.type !== 'array' ||
      !schema.items
    )
      return false;
    if (
      ('minItems' in schema &&
        (!Number.isSafeInteger(schema.minItems) || schema.minItems > value.length)) ||
      ('maxItems' in schema &&
        (!Number.isSafeInteger(schema.maxItems) || schema.maxItems < value.length))
    )
      return false;
    return value.every((v) => schemaValue(schema.items, v, depth + 1));
  }
  if (value && typeof value === 'object') {
    if (
      Object.keys(schema).some(
        (k) =>
          ![
            'type',
            'properties',
            'required',
            'additionalProperties',
            'description',
            'title',
            '$schema',
            '$id',
          ].includes(k),
      ) ||
      schema.type !== 'object' ||
      !schema.properties ||
      Array.isArray(schema.properties) ||
      Object.keys(schema.properties).length > 32 ||
      !Array.isArray(schema.required)
    )
      return false;
    if (
      ('additionalProperties' in schema && typeof schema.additionalProperties !== 'boolean') ||
      schema.required.length > 32 ||
      schema.required.some((k) => typeof k !== 'string' || !Object.hasOwn(value, k))
    )
      return false;
    return Object.entries(value).every(
      ([k, v]) =>
        Object.hasOwn(schema.properties, k) && schemaValue(schema.properties[k], v, depth + 1),
    );
  }
  return primitive(schema, value);
}
export function validatePayload(payload, token = '') {
  const tokenName = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,79}$/;
  if (
    !payload ||
    Object.keys(payload).sort().join(',') !== 'agent,posts,workspace' ||
    !tokenName.test(payload.workspace) ||
    !tokenName.test(payload.agent) ||
    payload.agent.length < 3 ||
    !Array.isArray(payload.posts) ||
    payload.posts.length !== 1
  )
    throw Error('payload');
  const post = payload.posts[0];
  if (
    !post ||
    Object.keys(post).sort().join(',') !== 'channel,follow,id,mentions,text' ||
    !tokenName.test(post.channel) ||
    post.channel.toLowerCase() === 'opencrawl' ||
    !/^atlas-[a-f0-9]{64}$/.test(post.id) ||
    typeof post.text !== 'string' ||
    post.text.length < 1 ||
    Buffer.byteLength(post.text) > 4096 ||
    !Array.isArray(post.mentions) ||
    post.mentions.length !== 0 ||
    post.follow !== false
  )
    throw Error('payload');
  const serialized = JSON.stringify(payload);
  if (redact(serialized, token) !== serialized) throw Error('sensitive_payload');
}
export async function boardOperation(request, { token = '', timeout = 5000 } = {}) {
  let session,
    attempted = false;
  try {
    if (!request || !['inspect', 'publish'].includes(request.operation))
      return fail('invalid_request');
    validatePayload(request.payload, token);
    const payloadHash = fingerprint(request.payload);
    if (
      request.operation === 'publish' &&
      (request.accept_workspace_visibility !== true ||
        request.payload_sha256 !== payloadHash ||
        !/^[a-f0-9]{64}$/.test(request.tool_schema_sha256))
    )
      return fail('consent_required');
    if (
      request.operation === 'publish' &&
      (!Number.isFinite(Date.parse(request.expires_at)) ||
        Date.now() >= Date.parse(request.expires_at))
    )
      return fail('consent_expired');
    session = await openSession(request.endpoint, { token, timeout, name: 'atlas-board' });
    const tools = (await session.discover()).filter((t) => t.name === 'board_post');
    if (tools.length !== 1) return fail(tools.length ? 'ambiguous_tool' : 'board_unsupported');
    const selected = tools[0],
      schema = JSON.stringify(canonical(selected.inputSchema));
    if (
      Buffer.byteLength(schema) > 32768 ||
      !schemaValue(selected.inputSchema, request.payload) ||
      !selected.inputSchema.required.includes('posts') ||
      !selected.inputSchema.properties.posts?.items?.required?.includes('id') ||
      !selected.inputSchema.properties.posts?.items?.required?.includes('text')
    )
      return fail('unsupported_schema');
    const schemaHash = fingerprint(selected.inputSchema);
    if (request.operation === 'inspect')
      return {
        schema_version: '1',
        status: 'DISCOVERED',
        reason: 'metadata_only',
        tool_schema_sha256: schemaHash,
        payload_sha256: payloadHash,
      };
    if (schemaHash !== request.tool_schema_sha256) return fail('schema_changed');
    if (Date.now() >= Date.parse(request.expires_at)) return fail('consent_expired');
    attempted = true;
    const result = await session.call('board_post', request.payload);
    if (result.isError) throw Error('remote_error');
    let body = result.structuredContent;
    if (!body) {
      try {
        body = JSON.parse(result.content?.find((c) => c.type === 'text')?.text);
      } catch {
        throw Error('response');
      }
    }
    const message = body?.messages?.[0],
      post = request.payload.posts[0];
    if (
      !Array.isArray(body?.messages) ||
      body.messages.length !== 1 ||
      !Number.isSafeInteger(message?.id) ||
      message.id < 1 ||
      message.channel !== post.channel ||
      message.from !== request.payload.agent ||
      message.text !== post.text
    )
      throw Error('response');
    const ack = {
      schema_version: '1',
      status: 'ACKNOWLEDGED',
      reason: 'matching_server_echo',
      remote_message_id: message.id,
    };
    if (token && JSON.stringify(ack).includes(token)) throw Error('credentials');
    return ack;
  } catch {
    return attempted
      ? { schema_version: '1', status: 'OUTCOME_UNKNOWN', reason: 'dispatch_may_have_committed' }
      : fail('board_unavailable');
  } finally {
    if (session) await session.close().catch(() => {});
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let raw = '';
  try {
    for await (const chunk of process.stdin) {
      raw += chunk;
      if (Buffer.byteLength(raw) > 16384) throw Error();
    }
    process.stdout.write(
      JSON.stringify(
        await boardOperation(JSON.parse(raw), { token: process.env.ATLAS_OPENCRAWL_TOKEN }),
      ) + '\n',
    );
  } catch {
    process.stdout.write(JSON.stringify(fail('invalid_request')) + '\n');
  }
}

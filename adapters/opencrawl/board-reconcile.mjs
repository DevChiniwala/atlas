// Only the pinned board_list/board_read APIs are callable here. Remote content
// is compared in memory; no remote text or instructions are returned or stored.
import { openSession } from './mcp-session.mjs';
import { fingerprint, schemaValue, validatePayload } from './board-publish.mjs';
import { pathToFileURL } from 'node:url';
const unavailable = () => ({
  schema_version: '1',
  status: 'UNAVAILABLE',
  reason: 'read_unavailable',
  matching_message_ids: [],
  scanned_count: 0,
  partial: true,
});
export function readArguments(payload, messageID = 0) {
  validatePayload(payload);
  if (!Number.isSafeInteger(messageID) || messageID < 0) throw Error('id');
  const select = ['id', 'from', 'channel', 'text'];
  return messageID
    ? { workspace: payload.workspace, ids: [messageID], select }
    : {
        workspace: payload.workspace,
        channels: [payload.posts[0].channel],
        from: [payload.agent],
        limit: 20,
        order: 'newest',
        select,
      };
}
export async function reconcileBoard(request, { token = '', timeout = 5000 } = {}) {
  let session;
  try {
    validatePayload(request.payload, token);
    const p = request.preview,
      check = { ...p, preview_hash: '' };
    const messageID = p?.arguments?.ids?.[0] ?? 0,
      args = readArguments(request.payload, messageID),
      tool = messageID ? 'board_read' : 'board_list';
    if (
      request.accept_read !== true ||
      p?.schema_version !== '1' ||
      p.tool_name !== tool ||
      p.payload_sha256 !== fingerprint(request.payload) ||
      p.preview_hash !== fingerprint(check) ||
      fingerprint(p.arguments) !== fingerprint(args)
    )
      return unavailable();
    session = await openSession(request.endpoint, {
      token,
      timeout,
      name: 'atlas-board-reconcile',
    });
    const tools = (await session.discover()).filter((t) => t.name === tool);
    if (
      tools.length !== 1 ||
      tools[0].annotations?.readOnlyHint !== true ||
      tools[0].annotations?.destructiveHint === true
    )
      throw Error('read_tool');
    const schema = tools[0].inputSchema;
    // JSON Schema omits required when all input fields are optional/defaulted.
    const checkedSchema = Object.hasOwn(schema, 'required') ? schema : { ...schema, required: [] };
    if (Buffer.byteLength(JSON.stringify(schema)) > 32768 || !schemaValue(checkedSchema, args))
      throw Error('schema');
    const result = await session.call(tool, args);
    if (result.isError) throw Error('remote');
    let body = result.structuredContent;
    if (!body) body = JSON.parse(result.content?.find((c) => c.type === 'text')?.text);
    if (
      !Array.isArray(body?.messages) ||
      body.messages.length > (messageID ? 1 : 20) ||
      (messageID && body.messages.length !== 1)
    )
      throw Error('response');
    const seen = new Set(),
      matches = [];
    for (const m of body.messages) {
      if (
        !m ||
        !Number.isSafeInteger(m.id) ||
        m.id < 1 ||
        seen.has(m.id) ||
        (messageID && m.id !== messageID) ||
        typeof m.from !== 'string' ||
        typeof m.channel !== 'string' ||
        typeof m.text !== 'string' ||
        Buffer.byteLength(m.text) > 16384
      )
        throw Error('response');
      seen.add(m.id);
      if (
        m.from === request.payload.agent &&
        m.channel === request.payload.posts[0].channel &&
        m.text === request.payload.posts[0].text
      )
        matches.push(m.id);
    }
    const status =
      matches.length === 1 ? 'MATCH_OBSERVED' : matches.length ? 'AMBIGUOUS' : 'NO_MATCH_OBSERVED';
    const output = {
      schema_version: '1',
      status,
      reason:
        status === 'MATCH_OBSERVED'
          ? 'matching_server_record'
          : status === 'AMBIGUOUS'
            ? 'multiple_matching_records'
            : 'bounded_read_no_match',
      matching_message_ids: matches.sort((a, b) => a - b),
      scanned_count: body.messages.length,
      partial: !messageID,
      tool_schema_sha256: fingerprint(schema),
    };
    if (token && JSON.stringify(output).includes(token)) throw Error('credentials');
    return output;
  } catch {
    return unavailable();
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
        await reconcileBoard(JSON.parse(raw), { token: process.env.ATLAS_OPENCRAWL_TOKEN }),
      ) + '\n',
    );
  } catch {
    process.stdout.write(JSON.stringify(unavailable()) + '\n');
  }
}

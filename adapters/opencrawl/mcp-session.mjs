// Bounded, endpoint-pinned MCP transport. No remote JSON-schema compilation.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { ListToolsResultSchema, CallToolResultSchema } from '@modelcontextprotocol/sdk/types.js';
import { endpointURL } from './client.mjs';
export async function openSession(
  endpoint,
  { token = '', timeout = 5000, name = 'atlas-context' } = {},
) {
  const url = endpointURL(endpoint);
  if (
    !Number.isInteger(timeout) ||
    timeout < 20 ||
    timeout > 10000 ||
    (token && (endpoint.includes(token) || decodeURIComponent(url.pathname).includes(token)))
  )
    throw Error('invalid_request');
  const boundedFetch = async (input, init) => {
    const requested = new URL(input instanceof Request ? input.url : input);
    if (requested.href !== url.href) throw Error('endpoint_changed');
    const response = await fetch(input, {
      ...init,
      redirect: 'error',
      signal: AbortSignal.any([
        ...(init?.signal ? [init.signal] : []),
        AbortSignal.timeout(timeout),
      ]),
    });
    if (response.headers.get('content-type')?.includes('text/event-stream'))
      throw Error('streaming');
    let size = 0;
    const chunks = [];
    if (response.body)
      for await (const chunk of response.body) {
        size += chunk.length;
        if (size > 1048576) throw Error('budget');
        chunks.push(chunk);
      }
    return new Response(Buffer.concat(chunks), {
      status: response.status,
      headers: response.headers,
    });
  };
  const client = new Client({ name, version: '0.1.0' }, { capabilities: {} });
  const transport = new StreamableHTTPClientTransport(url, {
    fetch: boundedFetch,
    requestInit: { headers: token ? { Authorization: `Bearer ${token}` } : {}, redirect: 'error' },
    reconnectionOptions: {
      maxRetries: 0,
      initialReconnectionDelay: 100,
      maxReconnectionDelay: 100,
      reconnectionDelayGrowFactor: 1,
    },
  });
  try {
    await client.connect(transport, { timeout });
  } catch {
    await client.close().catch(() => {});
    throw Error('unavailable');
  }
  return {
    async discover() {
      let cursor;
      const cursors = new Set(),
        tools = [];
      for (let page = 0; ; page++) {
        if (page >= 16) throw Error('discovery');
        const result = await client.request(
          { method: 'tools/list', params: cursor ? { cursor } : {} },
          ListToolsResultSchema,
          { timeout },
        );
        tools.push(...result.tools);
        if (tools.length > 128) throw Error('discovery');
        cursor = result.nextCursor;
        if (!cursor) break;
        if (cursors.has(cursor)) throw Error('discovery');
        cursors.add(cursor);
      }
      return tools;
    },
    call: (name, args) =>
      client.request(
        { method: 'tools/call', params: { name, arguments: args } },
        CallToolResultSchema,
        { timeout },
      ),
    version: () => client.getServerVersion()?.version ?? 'unknown',
    close: () => client.close(),
  };
}

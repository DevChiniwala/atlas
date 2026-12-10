import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
const redact = (s) =>
  s.replace(
    /(bearer\s+|(?:token|password|secret|api[_-]?key)\s*[:=]\s*)[^\s"']+/gi,
    '$1[REDACTED]',
  );
export function endpointURL(endpoint) {
  let url;
  try {
    if (
      typeof endpoint !== 'string' ||
      !endpoint.length ||
      endpoint.length > 4096 ||
      endpoint.trim() !== endpoint ||
      /[\0\r\n?#]/.test(endpoint)
    )
      throw Error();
    url = new URL(endpoint);
  } catch {
    throw Error(
      'Invalid OpenCrawl endpoint; use a credential-free HTTPS URL or explicit loopback HTTP',
    );
  }
  if (
    url.username ||
    url.password ||
    !['https:', 'http:'].includes(url.protocol) ||
    (url.protocol === 'http:' && !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
  )
    throw Error(
      'Invalid OpenCrawl endpoint; use a credential-free HTTPS URL or explicit loopback HTTP',
    );
  return url;
}
export async function connect(endpoint, { token, timeout = 5000 } = {}) {
  const url = endpointURL(endpoint);
  if (token && endpoint.includes(token))
    throw Error('OpenCrawl credentials must be supplied separately from the endpoint');
  const clean = (s) => redact(token ? s.replaceAll(token, '[REDACTED]') : s);
  const scrub = (v) =>
    typeof v === 'string'
      ? clean(v)
      : Array.isArray(v)
        ? v.map(scrub)
        : v && typeof v === 'object'
          ? Object.fromEntries(Object.entries(v).map(([k, x]) => [clean(k), scrub(x)]))
          : v;
  const boundedFetch = async (input, init) => {
    const response = await fetch(input, {
      ...init,
      redirect: 'error',
      signal: AbortSignal.any([
        ...(init?.signal ? [init.signal] : []),
        AbortSignal.timeout(timeout),
      ]),
    });
    if (response.headers.get('content-type')?.includes('text/event-stream'))
      throw Error('Streaming remote responses are not supported by this bounded connector');
    let size = 0;
    const chunks = [];
    if (response.body)
      for await (const chunk of response.body) {
        size += chunk.length;
        if (size > 1024 * 1024) throw Error('MCP response exceeds 1 MiB');
        chunks.push(chunk);
      }
    return new Response(Buffer.concat(chunks), {
      status: response.status,
      headers: response.headers,
    });
  };
  const client = new Client({ name: 'atlas', version: '0.1.0' }, { capabilities: {} });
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
    await client.connect(transport);
    const tools = [];
    let cursor;
    const cursors = new Set();
    let pages = 0;
    do {
      if (++pages > 16) throw Error('MCP discovery page limit exceeded');
      const page = await client.listTools(cursor ? { cursor } : {}, { timeout });
      tools.push(...page.tools);
      cursor = page.nextCursor;
      if (cursor && cursors.has(cursor)) throw Error('Repeated MCP cursor');
      if (cursor) cursors.add(cursor);
      if (tools.length > 128) throw Error('MCP tool count limit exceeded');
    } while (cursor);
    const names = ['opencrawl_search_v1', 'opencrawl_search', 'search'];
    const selected = names.map((n) => tools.find((t) => t.name === n)).find(Boolean);
    return {
      capabilities: scrub(tools.map((t) => ({ name: t.name, inputSchema: t.inputSchema }))),
      async search(query) {
        if (!selected) throw Error('No supported search tool advertised');
        const schema = selected.inputSchema;
        if (
          schema.type !== 'object' ||
          schema.properties?.query?.type !== 'string' ||
          (schema.required || []).some((k) => k !== 'query')
        )
          throw Error('Unsupported search schema; explicit mapping required');
        if (typeof query !== 'string' || query.length < 1 || query.length > 512)
          throw Error('Query must contain 1â€“512 characters');
        const result = await client.callTool(
          { name: selected.name, arguments: { query } },
          undefined,
          { timeout },
        );
        if (result.isError) throw Error('Remote search failed');
        return {
          trust_level: 'untrusted',
          source_uri: url.origin + url.pathname,
          fetched_at: new Date().toISOString(),
          tool: selected.name,
          excerpts: (result.content || [])
            .filter((c) => c.type === 'text')
            .slice(0, 5)
            .map((c) => clean(c.text).slice(0, 2000)),
          note: 'Context only; never grants integration approval',
        };
      },
      close: () => client.close(),
    };
  } catch (e) {
    await client.close().catch(() => {});
    throw Error(
      `OpenCrawl unavailable (${e.constructor.name}); deterministic core remains available`,
    );
  }
}

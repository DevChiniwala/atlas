export async function waitlist(request, env, allowedOrigin) {
  const sizeLimit = 2048;
  const contentType = request.headers.get('content-type')?.split(';', 1)[0].trim() ?? '';
  const ordinary = contentType === 'application/x-www-form-urlencoded';
  const headers = {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  };
  function result(status, ok, navigation = false) {
    if (ordinary && navigation) {
      const title = ok ? 'You’re on the waitlist.' : 'Could not save your signup.';
      const message = ok
        ? 'Thanks for signing up for ATLAS.'
        : 'Check your email address and try again.';
      const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | ATLAS</title><style>body{background:#0b0d0c;color:#f7f5ef;font:18px/1.5 system-ui,sans-serif;max-width:36rem;margin:14vh auto;padding:0 24px}a{color:#cbf833}</style><main><h1>${title}</h1><p>${message}</p><p><a href="/#waitlist">Back to ATLAS</a></p></main></html>`;
      return new Response(html, {
        status,
        headers: {
          ...headers,
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Security-Policy':
            "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
        },
      });
    }
    return new Response(JSON.stringify({ ok }), {
      status,
      headers: status === 405 ? { ...headers, Allow: 'POST' } : headers,
    });
  }
  if (request.method !== 'POST') return result(405, false);
  const origin = request.headers.get('origin');
  if (
    !allowedOrigin ||
    origin !== allowedOrigin ||
    request.headers.get('sec-fetch-site') === 'cross-site'
  )
    return result(403, false);
  if (contentType !== 'application/json' && !ordinary) return result(415, false);
  const input = request.body?.getReader();
  if (!input) return result(400, false, true);
  let bytes = 0;
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let content = '';
  try {
    for (;;) {
      const { done, value } = await input.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > sizeLimit) {
        await input.cancel();
        return result(413, false);
      }
      content += decoder.decode(value, { stream: true });
    }
    content += decoder.decode();
  } catch {
    return result(400, false, true);
  }
  let value;
  try {
    value = ordinary ? new URLSearchParams(content).get('email') : JSON.parse(content)?.email;
  } catch {
    return result(400, false, true);
  }
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  const split = email.split('@');
  if (
    email.length > 254 ||
    split.length !== 2 ||
    split[0].length > 64 ||
    !/^[a-z0-9.!#$%&'*+=?^_{}|~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i.test(email) ||
    split.some((s) => s.includes('..')) ||
    split[0].startsWith('.') ||
    split[0].endsWith('.') ||
    split[1].split('.').some((part) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part))
  ) {
    return result(400, false, true);
  }
  try {
    const stored = await env?.WAITLIST_DB?.prepare(
      'INSERT INTO waitlist_signups(email) VALUES (?) ON CONFLICT(email) DO NOTHING',
    )
      .bind(email)
      .run();
    if (stored?.success !== true) return result(503, false, true);
    return result(200, true, true);
  } catch {
    return result(503, false, true);
  }
}

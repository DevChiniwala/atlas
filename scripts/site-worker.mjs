import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { waitlist } from './site-waitlist.mjs';

const hash = (value, encoding = 'hex') => createHash('sha256').update(value).digest(encoding);

// Select only a bounded local manifest. Its hashes are observations, not signatures
// or authority to execute code; the online checker always uses its fixed origin.
export function readSiteBuildProof(root, args = []) {
  const invalid = () => Error('Invalid static build proof or arguments');
  if (args.length && (args.length !== 2 || args[0] !== '--build-proof' || !args[1]))
    throw invalid();
  const limit = 1024 * 1024;
  let bytes, file;
  try {
    const base = fs.realpathSync(root);
    const requested = path.resolve(root, args[1] || 'docs/evidence/site-current-build.json');
    if (!fs.lstatSync(requested).isFile() || fs.lstatSync(requested).isSymbolicLink())
      throw invalid();
    file = fs.realpathSync(requested);
    const relative = path.relative(base, file);
    if (
      !relative ||
      path.isAbsolute(relative) ||
      relative === '..' ||
      relative.startsWith('..' + path.sep)
    )
      throw invalid();
    const fd = fs.openSync(file, 'r');
    try {
      if (!fs.fstatSync(fd).isFile() || fs.fstatSync(fd).size > limit) throw invalid();
      const buffer = Buffer.alloc(limit + 1);
      let used = 0,
        count;
      while (
        used < buffer.length &&
        (count = fs.readSync(fd, buffer, used, buffer.length - used, used)) > 0
      )
        used += count;
      if (used > limit) throw invalid();
      bytes = buffer.subarray(0, used);
    } finally {
      fs.closeSync(fd);
    }
    const proof = JSON.parse(bytes.toString('utf8'));
    if (
      proof.schema_version !== '1' ||
      !Number.isSafeInteger(proof.assets) ||
      proof.assets < 1 ||
      proof.assets > 512 ||
      !/^[a-f0-9]{64}$/.test(proof.worker_sha256) ||
      !Number.isSafeInteger(proof.static_bytes) ||
      proof.static_bytes < 1 ||
      proof.static_bytes > 32 * 1024 * 1024 ||
      !proof.assets_sha256 ||
      typeof proof.assets_sha256 !== 'object' ||
      Array.isArray(proof.assets_sha256) ||
      Object.keys(proof.assets_sha256).length !== proof.assets
    )
      throw invalid();
    for (const [route, digest] of Object.entries(proof.assets_sha256)) {
      if (
        !route.startsWith('/') ||
        route.startsWith('//') ||
        /[\\%?#\x00-\x1f]/.test(route) ||
        route.split('/').some((part) => part === '.' || part === '..') ||
        !/^[a-f0-9]{64}$/.test(digest)
      )
        throw invalid();
    }
    return {
      proof,
      sha256: hash(bytes),
      path: path.relative(base, file).split(path.sep).join('/'),
    };
  } catch {
    throw invalid();
  }
}

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
};

export function contentPolicy(html = '', allowSignup = false) {
  const hashes = new Set();
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    if (!/\bsrc\s*=/i.test(match[1]) && match[2])
      hashes.add(`'sha256-${hash(match[2], 'base64')}'`);
  }
  return [
    "default-src 'self'",
    `script-src 'self' ${[...hashes].sort().join(' ')}`.trim(),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    allowSignup ? "form-action 'self'" : "form-action 'none'",
    'upgrade-insecure-requests',
  ].join('; ');
}

// Self-contained so the build can embed it without bundling or runtime packages.
// No SSR, upstream fetch, credentials, local API, storage or mutable application state.
export function staticHandler(records) {
  const emptyPolicy =
    "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";
  return {
    async fetch(request) {
      let route;
      try {
        const raw = new URL(request.url).pathname;
        if (/%2f|%5c/i.test(raw)) throw Error();
        route = decodeURIComponent(raw);
        if (/[\\\x00-\x1f%]/.test(route) || route.split('/').includes('..')) throw Error();
      } catch {
        return reply('Invalid path', 400);
      }
      if (!['GET', 'HEAD'].includes(request.method)) return reply('Method not allowed', 405);
      let key = route;
      if (key.endsWith('/')) key += 'index.html';
      let entry = Object.hasOwn(records, key) ? records[key] : null;
      if (!entry && !route.endsWith('/') && Object.hasOwn(records, route + '/index.html'))
        return reply(null, 308, null, {
          Location: route + '/' + new URL(request.url).search,
        });
      const status = entry ? 200 : 404;
      entry ||= records['/404.html'];
      if (!entry) return reply('Not found', 404);
      const headers = {
        'Content-Type': entry.type,
        ETag: entry.etag,
        'Cache-Control': key.startsWith('/_next/static/')
          ? 'public, max-age=31536000, immutable, no-transform'
          : 'public, max-age=0, must-revalidate, no-transform',
      };
      if (
        status === 200 &&
        (request.headers.get('if-none-match') || '')
          .split(',')
          .some((v) => v.trim().replace(/^W\//, '') === entry.etag || v.trim() === '*')
      )
        return reply(null, 304, entry, headers);
      const bytes =
        request.method === 'HEAD'
          ? null
          : Uint8Array.from(atob(entry.body), (c) => c.charCodeAt(0));
      headers['Content-Length'] = String(entry.bytes);
      return reply(bytes, status, entry, headers);

      function reply(body, code, asset, extra = {}) {
        const headers = {
          'Strict-Transport-Security': 'max-age=31536000',
          'Content-Security-Policy': asset?.csp || emptyPolicy,
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'strict-origin-when-cross-origin',
          'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
          'X-Frame-Options': 'DENY',
          'Content-Type': 'text/plain; charset=utf-8',
          ...extra,
        };
        if (code === 405) headers.Allow = 'GET, HEAD';
        return new Response(request.method === 'HEAD' ? null : body, {
          status: code,
          headers,
        });
      }
    },
  };
}

export function buildSiteWorker(input, output, projectId, { waitlistOrigin } = {}) {
  if (!/^appgprj_[a-z0-9]+$/.test(projectId)) throw Error('Existing Site ID required');
  if (waitlistOrigin !== undefined) {
    const origin = URL.parse(waitlistOrigin);
    const loopback =
      origin?.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(origin.hostname);
    if (waitlistOrigin !== origin?.origin || (!loopback && origin?.protocol !== 'https:'))
      throw Error('Waitlist requires one exact HTTPS site origin (or HTTP loopback for tests)');
  }
  const enableWaitlist = waitlistOrigin !== undefined;
  if (fs.lstatSync(input).isSymbolicLink()) throw Error('Symlinked export refused');
  input = fs.realpathSync(input);
  if (!fs.statSync(input).isDirectory()) throw Error('Static export directory required');
  const records = Object.create(null);
  let total = 0;
  function visit(directory) {
    for (const entry of fs
      .readdirSync(directory, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.name.startsWith('.')) throw Error('Hidden export entry refused');
      const file = path.join(directory, entry.name);
      if (entry.isSymbolicLink()) throw Error('Symlinked export entry refused');
      if (entry.isDirectory()) {
        visit(file);
        continue;
      }
      if (!entry.isFile()) throw Error('Non-regular export entry refused');
      const type = types[path.extname(entry.name)];
      if (!type) throw Error(`Unsupported static asset type: ${path.extname(entry.name)}`);
      const bytes = fs.readFileSync(file);
      total += bytes.length;
      if (total > 8 * 1024 * 1024 || Object.keys(records).length >= 512)
        throw Error('Static export budget exceeded');
      const key = '/' + path.relative(input, file).split(path.sep).join('/');
      if (/[\\\x00-\x1f%?#]/.test(key)) throw Error('Unsupported export path');
      records[key] = {
        body: bytes.toString('base64'),
        type,
        bytes: bytes.length,
        etag: `"${hash(bytes)}"`,
        csp: contentPolicy(
          type.startsWith('text/html') ? bytes.toString('utf8') : '',
          enableWaitlist && key === '/index.html',
        ),
      };
    }
  }
  visit(input);
  for (const key of [
    '/index.html',
    '/404.html',
    '/dashboard/index.html',
    '/third-party-notices.txt',
  ])
    if (!records[key]) throw Error(`Required static asset absent: ${key}`);
  const home = Buffer.from(records['/index.html'].body, 'base64').toString('utf8');
  if (/\baction="\/api\/waitlist"/.test(home) !== enableWaitlist)
    throw Error('Use NEXT_PUBLIC_ATLAS_WAITLIST=1 and a Worker waitlist origin together');
  const handler = `(${staticHandler.toString()})(records)`;
  const entry = enableWaitlist
    ? `const pages=${handler};\nconst submit = (${waitlist.toString()});\nexport default {fetch(request, env) {\n  return new URL(request.url).pathname === "/api/waitlist" ? submit(request, env, ${JSON.stringify(waitlistOrigin)}) : pages.fetch(request);\n}};\n`
    : `export default ${handler};\n`;
  const source = `// ATLAS original static-export delivery adapter. No server rendering.\nconst records=${JSON.stringify(records)};\n${entry}`;
  const migration = path.join(output, 'drizzle', '0000_waitlist.sql');
  if (!enableWaitlist && fs.existsSync(path.dirname(migration)))
    throw Error('Use a fresh output directory when changing waitlist configuration');
  // Refuse aliases before writing; never recursively delete an existing build.
  for (const directory of [
    output,
    path.join(output, 'server'),
    path.join(output, '.openai'),
    ...(enableWaitlist ? [path.dirname(migration)] : []),
  ]) {
    if (fs.existsSync(directory) && fs.lstatSync(directory).isSymbolicLink())
      throw Error('Symlinked output refused');
    fs.mkdirSync(directory, { recursive: true });
  }
  const worker = path.join(output, 'server/index.js');
  const manifest = path.join(output, '.openai/hosting.json');
  for (const file of [worker, manifest, ...(enableWaitlist ? [migration] : [])])
    if (
      fs.existsSync(file) &&
      (!fs.lstatSync(file).isFile() || fs.lstatSync(file).isSymbolicLink())
    )
      throw Error('Non-regular output refused');
  fs.writeFileSync(worker, source);
  fs.writeFileSync(
    manifest,
    JSON.stringify(
      { project_id: projectId, ...(enableWaitlist ? { d1: 'WAITLIST_DB' } : {}) },
      null,
      2,
    ) + '\n',
  );
  if (enableWaitlist)
    fs.copyFileSync(
      path.join(import.meta.dirname, '../web/waitlist/migrations/0000_waitlist.sql'),
      migration,
    );
  return {
    schema_version: '1',
    assets: Object.keys(records).length,
    static_bytes: total,
    worker_sha256: hash(source),
    worker_bytes: Buffer.byteLength(source),
    assets_sha256: Object.fromEntries(
      Object.entries(records).map(([key, value]) => [key, value.etag.slice(1, -1)]),
    ),
    scope: enableWaitlist
      ? 'Static-export pages plus an opt-in waitlist endpoint; no email delivery'
      : 'Unchanged static-export bytes embedded in a supported Worker ESM; no SSR or API routes',
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const [input, output, projectId, ...options] = process.argv.slice(2);
  if (
    !input ||
    !output ||
    !projectId ||
    (options.length && (options.length !== 2 || options[0] !== '--waitlist-origin' || !options[1]))
  )
    throw Error(
      'Usage: node scripts/site-worker.mjs INPUT OUTPUT EXISTING_SITE_ID [--waitlist-origin ORIGIN]',
    );
  const result = buildSiteWorker(path.resolve(input), path.resolve(output), projectId, {
    waitlistOrigin: options[1],
  });
  fs.writeFileSync(
    path.join(path.resolve(output), 'build-proof.json'),
    JSON.stringify(result, null, 2) + '\n',
  );
  console.log(JSON.stringify({ ...result, assets_sha256: undefined }));
}

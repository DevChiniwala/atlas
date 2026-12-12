import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { buildSiteWorker } from './site-worker.mjs';

const root = resolve(import.meta.dirname, '..');
const output = mkdtempSync(resolve(tmpdir(), 'atlas-waitlist-smoke-'));
const db = new DatabaseSync(':memory:');
db.exec(readFileSync(resolve(root, 'web/waitlist/migrations/0000_waitlist.sql'), 'utf8'));
const env = {
  WAITLIST_DB: {
    prepare(sql) {
      return {
        bind: (email) => ({
          run: () => {
            db.prepare(sql).run(email);
            return { success: true };
          },
        }),
      };
    },
  },
};
const signupRows = () =>
  db
    .prepare('SELECT email FROM waitlist_signups')
    .all()
    .map((row) => row.email);
let worker, origin, browser;
const server = createServer(async (request, response) => {
  try {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const handled = await worker.fetch(
      new Request(origin + request.url, {
        method: request.method,
        headers: request.headers,
        ...(request.method === 'POST' ? { body: Buffer.concat(chunks) } : {}),
      }),
      env,
    );
    response.writeHead(handled.status, Object.fromEntries(handled.headers));
    response.end(Buffer.from(await handled.arrayBuffer()));
  } catch {
    response.writeHead(500).end();
  }
});

try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = `http://127.0.0.1:${server.address().port}`;
  buildSiteWorker(resolve(root, 'web/out'), output, 'appgprj_waitlisttest', {
    waitlistOrigin: origin,
  });
  worker = (await import(pathToFileURL(resolve(output, 'server/index.js')).href)).default;
  const browserOptions = process.env.ATLAS_BROWSER_EXECUTABLE
    ? { executablePath: process.env.ATLAS_BROWSER_EXECUTABLE }
    : process.env.ATLAS_BROWSER_CHANNEL === 'bundled'
      ? {}
      : { channel: process.env.ATLAS_BROWSER_CHANNEL || 'chrome' };
  browser = await chromium.launch({ ...browserOptions, headless: true });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(8000);
  const form = page.locator('#waitlist');
  const submit = form.getByRole('button', { name: 'Join the waitlist' });
  const joined = form.getByText('You’re on the waitlist.', { exact: true });
  await page.goto(origin + '/?waitlist=joined');
  await page.getByRole('link', { name: 'Join the waitlist', exact: true }).tap();
  assert.equal(new URL(page.url()).hash, '#waitlist');
  await submit.waitFor();
  assert.equal(await joined.count(), 0);
  console.log('PASS query string alone cannot show confirmation');

  await form.getByRole('textbox', { name: 'Email address' }).fill('atlas-smoke@example.invalid');
  for (const [kind, body] of [
    ['unexpected HTML', { status: 200, contentType: 'text/html', body: 'Sign in required' }],
    ['negative JSON', { status: 200, json: { ok: false } }],
  ]) {
    await page.route('**/api/waitlist', (route) => route.fulfill(body));
    await submit.tap();
    await form.getByRole('alert').waitFor();
    assert.equal(await joined.count(), 0);
    assert.deepEqual(signupRows(), []);
    await page.unroute('**/api/waitlist');
    console.log(`PASS ${kind} cannot show confirmation`);
  }
  await submit.tap();
  await joined.waitFor();
  assert.deepEqual(signupRows(), ['atlas-smoke@example.invalid']);
  console.log('PASS mobile signup is persisted before confirmation');

  const noJs = await browser.newPage({ javaScriptEnabled: false });
  noJs.setDefaultTimeout(8000);
  await noJs.goto(origin + '/#waitlist');
  await noJs.getByRole('textbox', { name: 'Email address' }).fill('ATLAS-SMOKE@EXAMPLE.INVALID');
  await noJs.getByRole('button', { name: 'Join the waitlist' }).click();
  await noJs.getByRole('heading', { name: 'You’re on the waitlist.' }).waitFor();
  assert.deepEqual(signupRows(), ['atlas-smoke@example.invalid']);
  console.log('PASS no-JavaScript signup, including case-insensitive deduplication');
} finally {
  await browser?.close();
  if (server.listening) await new Promise((done) => server.close(done));
  db.close();
  rmSync(output, { recursive: true, force: true });
}

import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { staticPreview, root } from './static-preview.mjs';

// Every remote-looking origin is intercepted and served from the local export.
// No request in this test contacts a public host or uses a real credential.
const preview = await staticPreview();
const browser = await chromium.launch({
  ...(process.env.ATLAS_BROWSER_CHANNEL === 'bundled'
    ? {}
    : { channel: process.env.ATLAS_BROWSER_CHANNEL || 'chrome' }),
  headless: true,
});
const checks = [];
try {
  for (const origin of [
    'https://atlas.example.invalid',
    'http://atlas.example.invalid',
    'https://127.0.0.1.example.invalid',
    'https://localhost.example.invalid',
  ]) {
    const context = await browser.newContext();
    const api = [];
    await context.addInitScript(() =>
      sessionStorage.setItem('atlas-token', 'saved_fixture_credential'),
    );
    await context.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) throw Error('Unexpected external origin');
      if (url.pathname.startsWith('/api/')) {
        api.push(url.pathname);
        return route.fulfill({ status: 401, body: '' });
      }
      const response = await route.fetch({
        url: preview.url + url.pathname + url.search,
      });
      return route.fulfill({ response });
    });
    try {
      const page = await context.newPage();
      await page.goto(origin + '/dashboard/#token=fragment_fixture_credential');
      await page.getByText('Fixture mode.', { exact: false }).waitFor();
      await page.getByText('Public demo only.', { exact: false }).waitFor();
      assert.equal(await page.evaluate(() => location.hash), '');
      assert.equal(await page.evaluate(() => sessionStorage.getItem('atlas-token')), null);
      for (const tab of ['Conflicts', 'Graph', 'Verification', 'Settings'])
        await page.getByRole('button', { name: tab, exact: false }).click();
      await page.waitForTimeout(300);
      assert.deepEqual(api, [], 'Hosted demo must never request an API');
      assert.doesNotMatch(await page.locator('body').innerText(), /fixture_credential/);
      checks.push({ origin, status: 'PASS', api_requests: api.length });
    } finally {
      await context.close();
    }
  }

  const context = await browser.newContext();
  const authorizations = [];
  await context.route('**/api/v1/**', (route) => {
    authorizations.push(route.request().headers().authorization);
    const isState = new URL(route.request().url()).pathname.endsWith('/state');
    return route.fulfill({
      json: isState
        ? {
            mode: 'live',
            repository: { root: '/fixture/local' },
            tasks: [],
            claims: [],
            events: [],
            receipts: [],
          }
        : {
            sessions: [],
            changesets: [],
            symbols: [],
            edges: [],
            decisions: [],
            stale_decisions: [],
          },
    });
  });
  try {
    const page = await context.newPage();
    await page.goto(preview.url + '/dashboard/#token=local_fixture_credential');
    await page.getByText('/fixture/local', { exact: true }).waitFor();
    assert.equal(await page.evaluate(() => location.hash), '');
    await page.reload();
    await page.getByText('/fixture/local', { exact: true }).waitFor();
    assert.ok(authorizations.length >= 4);
    assert.ok(authorizations.every((value) => value === 'Bearer local_fixture_credential'));
    await page.getByRole('button', { name: 'Disconnect local API' }).click();
    await page.getByText('Fixture mode.', { exact: false }).waitFor();
    assert.equal(await page.evaluate(() => sessionStorage.getItem('atlas-token')), null);
    checks.push({ origin: 'loopback', status: 'PASS', refresh_and_disconnect: true });
  } finally {
    await context.close();
  }
  const result = {
    schema_version: '1',
    browser: browser.version(),
    simulated_origins: true,
    checks,
  };
  fs.writeFileSync(
    path.join(root, 'docs/evidence/dashboard-origin-smoke.json'),
    JSON.stringify(result, null, 2) + '\n',
  );
  console.log(JSON.stringify(result));
} finally {
  await browser.close();
  await preview.close();
}

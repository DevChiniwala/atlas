import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root = path.resolve(import.meta.dirname, '..'),
  binary = path.join(root, 'bin', process.platform === 'win32' ? 'atlas.exe' : 'atlas');
const evidence = JSON.parse(
  fs.readFileSync(
    path.resolve(root, process.env.ATLAS_DEMO_EVIDENCE || 'docs/evidence/offline-demo.json'),
    'utf8',
  ),
);
const server = spawn(binary, ['--repo', evidence.evidence[1].directory, 'open'], {
  cwd: root,
  windowsHide: true,
  env: { ...process.env, ATLAS_DASHBOARD_PORT: '0' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let browser;
try {
  const url = await new Promise((resolve, reject) => {
    let data = '';
    const timer = setTimeout(() => reject(Error('dashboard startup timeout')), 15000);
    server.stdout.on('data', (b) => {
      data += b;
      const m = data.match(/http:\/\/127\.0\.0\.1:\d+\/dashboard\/#token=[^\s]+/);
      if (m) {
        clearTimeout(timer);
        resolve(m[0]);
      }
    });
    server.on('exit', () => {
      clearTimeout(timer);
      reject(Error('dashboard exited before readiness'));
    });
  });
  const origin = new URL(url).origin;
  browser = await chromium.launch({
    ...(process.env.ATLAS_BROWSER_CHANNEL === 'bundled'
      ? {}
      : { channel: process.env.ATLAS_BROWSER_CHANNEL || 'chrome' }),
    headless: true,
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(origin + '/');
  await page
    .getByRole('heading', { name: 'Run parallel coding agents without breaking main.' })
    .waitFor();
  await page.getByRole('button', { name: 'Without ATLAS', exact: true }).click();
  await page.getByText('Failure found after combining').waitFor();
  await page.getByRole('button', { name: 'With ATLAS', exact: true }).click();
  await page.getByText('Integration blocked', { exact: false }).waitFor();
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForFunction(() => scrollY === 0);
  await page.screenshot({
    path: path.join(root, 'docs/evidence/website-desktop.png'),
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Toggle light and dark theme' }).click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'light');
  await page.screenshot({
    path: path.join(root, 'docs/evidence/website-light.png'),
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForFunction(() => scrollY === 0);
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    true,
    'mobile horizontal overflow',
  );
  await page.screenshot({
    path: path.join(root, 'docs/evidence/website-mobile.png'),
    fullPage: true,
  });
  await page.goto(url);
  await page.getByText('LOCAL LEDGER', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Verification', exact: false }).click();
  await page.getByRole('heading', { name: 'Run approved policy' }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Verify candidate' }).isDisabled(), true);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Verify candidate' }).click();
  await page.getByRole('status').filter({ hasText: 'Job completed' }).waitFor({ timeout: 60000 });
  await page.getByRole('button', { name: 'Verify candidate' }).click();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.getByRole('status').filter({ hasText: 'Job cancelled' }).waitFor({ timeout: 60000 });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({
    path: path.join(root, 'docs/evidence/dashboard-live.png'),
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Runs', exact: false }).click();
  await page.getByRole('heading', { name: 'Event ledger' }).waitFor();
  await page.goto(origin + '/docs/');
  await page.getByRole('heading', { name: 'Run the evidence.' }).waitFor();
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Skip to content');
  assert.deepEqual(errors, []);
  const unauthorized = await context.request.get(origin + '/api/v1/state');
  assert.equal(unauthorized.status(), 401);
  const result = {
    executed_at: new Date().toISOString(),
    browser: browser.version(),
    checks: [
      'desktop website',
      'demo toggle',
      'light theme',
      'mobile overflow',
      'live ledger dashboard',
      'approval disabled by default',
      'explicit verification job completion',
      'verification job cancellation',
      'events',
      'docs',
      'keyboard skip link',
      'unauthorized API denied',
    ],
    page_errors: errors,
  };
  fs.writeFileSync(
    path.join(root, 'docs/evidence/web-smoke.json'),
    JSON.stringify(result, null, 2),
  );
  console.log(JSON.stringify(result));
} finally {
  await browser?.close();
  server.kill();
}

import { compareTerminal, openSection } from './dashboard-controls.mjs';
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { openDashboard } from './dashboard-test-session.mjs';

const args = process.argv.slice(2);
assert.ok(
  args.length === 0 || (args.length === 1 && args[0] === '--require-verified'),
  'Expected --require-verified or no flags',
);
if (process.env.ATLAS_DEMO_EVIDENCE && !args.length)
  throw Error(
    'Use --require-verified for approved demo evidence or unset ATLAS_DEMO_EVIDENCE for the offline test',
  );
const session = await openDashboard({ requireVerified: args.length === 1 });
const { url, output } = session;
let browser;
try {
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
  let submissions = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url() === origin + '/api/v1/verify') submissions++;
  });
  await page.goto(origin + '/');
  await page.getByRole('heading', { name: /Agents pass alone\.\s*Atlas proves they pass together\./ }).waitFor();
  await compareTerminal(page);
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForFunction(() => scrollY === 0);
  await page.screenshot({ path: path.join(output, 'website-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Toggle light and dark theme' }).click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'light');
  await page.screenshot({ path: path.join(output, 'website-light.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForFunction(() => scrollY === 0);
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    true,
    'mobile horizontal overflow',
  );
  await page.screenshot({ path: path.join(output, 'website-mobile.png'), fullPage: true });
  await page.goto(url);
  await page.getByText('LOCAL LEDGER', { exact: true }).waitFor();
  await page.getByRole('heading', { name: 'No verification receipts yet' }).waitFor();
  await page.getByRole('button', { name: 'Inspect branches', exact: true }).click();
  await page.getByRole('heading', { name: 'Conflicts', level: 1 }).waitFor();
  for (const [label, ref] of [
    ['Left branch', 'refs/heads/agent/a'],
    ['Right branch', 'refs/heads/agent/b'],
  ]) {
    await page.getByRole('combobox', { name: label }).selectOption(ref);
  }
  await page.getByRole('button', { name: 'Run preflight' }).click();
  await page
    .getByRole('heading', { name: 'NO_DETECTED_CONFLICT', exact: true })
    .waitFor({ timeout: 55000 });
  await page.getByRole('button', { name: 'Review these branches' }).click();
  await page.getByRole('heading', { name: 'Run approved policy' }).waitFor();
  const verify = page.getByRole('button', { name: 'Verify candidate' });
  const approve = page.getByRole('checkbox', {
    name: 'I approve executing the configured checks.',
  });
  assert.equal(await verify.isDisabled(), true);
  assert.equal(
    await page.getByRole('textbox', { name: 'Left branch' }).inputValue(),
    'refs/heads/agent/a',
  );
  assert.equal(
    await page.getByRole('textbox', { name: 'Right branch' }).inputValue(),
    'refs/heads/agent/b',
  );
  let proof, verificationChecks;
  if (session.approved) {
    // Use the same response that the UI consumed. Never reconstruct the
    // local bearer credential or poll a second time from the test runner.
    const polls = new Map();
    const remember = (response) => {
      if (
        response.request().method() === 'GET' &&
        response.url().startsWith(origin + '/api/v1/jobs/') &&
        response.status() === 200
      )
        polls.set(response.url(), response);
    };
    page.on('response', remember);
    await approve.check();
    const [response] = await Promise.all([
      page.waitForResponse(
        (r) => r.request().method() === 'POST' && r.url() === origin + '/api/v1/verify',
      ),
      verify.click(),
    ]);
    assert.equal(response.status(), 202);
    const job = await response.json();
    assert.ok(typeof job.id === 'string' && /^[a-zA-Z0-9_-]+$/.test(job.id));
    await page.getByRole('status').filter({ hasText: 'Job completed' }).waitFor({ timeout: 90000 });
    page.off('response', remember);
    const current = polls.get(origin + '/api/v1/jobs/' + job.id);
    assert.ok(current, 'No poll response for the submitted verification');
    const completed = await current.json();
    assert.equal(completed.id, job.id);
    proof = session.verify(completed);
    assert.equal(await approve.isChecked(), false);
    assert.equal(await verify.isDisabled(), true);
    await approve.check();
    await verify.click();
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await page.getByRole('status').filter({ hasText: 'Job cancelled' }).waitFor({ timeout: 60000 });
    assert.equal(await approve.isChecked(), false);
    assert.equal(submissions, 2);
    verificationChecks = [
      'fresh approval per execution',
      'new PASS matches the reviewed inputs and saved receipt',
      'verification job cancellation',
    ];
  } else {
    await page.getByText('Policy incomplete or invalid.', { exact: true }).waitFor();
    assert.equal(await approve.isDisabled(), true);
    assert.equal(await verify.isDisabled(), true);
    await page.getByRole('button', { name: 'Check again', exact: true }).click();
    await page.getByText('Policy incomplete or invalid.', { exact: true }).waitFor();
    assert.equal(await verify.isDisabled(), true);
    assert.equal(submissions, 0);
    proof = { verdict: 'NOT_VERIFIED', checks: 0 };
    verificationChecks = [
      'incomplete policy reported',
      'verification remains disabled after refresh',
      'zero verification submissions',
    ];
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ path: path.join(output, 'dashboard-live.png'), fullPage: true });
  await openSection(page, 'Runs');
  await page.getByRole('heading', { name: 'Event ledger' }).waitFor();
  await openSection(page, 'Settings');
  await page.getByRole('heading', { name: 'Repository folder' }).waitFor();
  const fullPath = await page.locator('.workspace-path').textContent();
  assert.ok(fullPath && fullPath === (await page.locator('.repo-crumb code').textContent()));
  assert.equal(await page.locator('.repo-crumb code').getAttribute('title'), fullPath);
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
    mode: session.mode,
    verification: proof,
    submissions,
    checks: [
      'desktop website',
      'demo toggle',
      'light theme',
      'mobile overflow',
      'live ledger dashboard with an empty history and direct inspection',
      'live preflight handoff',
      ...verificationChecks,
      'events',
      'docs',
      'keyboard skip link',
      'unauthorized API denied',
    ],
    page_errors: errors,
  };
  fs.writeFileSync(path.join(output, 'web-smoke.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result));
} finally {
  try {
    await browser?.close();
  } finally {
    await session.close();
  }
}

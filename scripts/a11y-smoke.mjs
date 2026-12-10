import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = path.resolve(import.meta.dirname, '..');
const binary = path.join(root, 'bin', process.platform === 'win32' ? 'atlas.exe' : 'atlas');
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
    const timer = setTimeout(() => reject(Error('startup timeout')), 15000);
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
      reject(Error('exited'));
    });
  });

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
  const checks = [];

  // Landing page a11y
  const landing = await context.newPage();
  await landing.goto(new URL(url).origin + '/');
  await landing
    .getByRole('heading', { name: 'Run parallel coding agents without breaking main.' })
    .waitFor();

  const h1 = await landing.locator('h1').count();
  assert.ok(h1 >= 1, 'landing page must have at least one h1');
  checks.push('landing-h1-exists');

  const imgs = await landing.locator('img:not([alt])').count();
  assert.equal(imgs, 0, 'all images must have alt attributes');
  checks.push('images-have-alt');

  const skipLink = await landing.evaluate(() => {
    const el = document.querySelector('a[href="#main"], a[href="#content"], [class*="skip"]');
    return el?.textContent || null;
  });
  assert.ok(skipLink, 'skip-to-content link must exist');
  checks.push('skip-link-exists');

  const htmlLang = await landing.evaluate(() => document.documentElement.lang);
  assert.ok(htmlLang && htmlLang.length >= 2, 'html element must have lang attribute');
  checks.push('html-lang');

  const buttons = await landing.locator('button').all();
  for (const btn of buttons) {
    const text = (await btn.textContent()).trim();
    const label = await btn.getAttribute('aria-label');
    assert.ok(text || label, 'every button must have text or aria-label');
  }
  checks.push('buttons-accessible-names');

  const focusVisible = await landing.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    const sheets = Array.from(document.styleSheets);
    for (const sheet of sheets) {
      try {
        for (const rule of sheet.cssRules) {
          if (rule.selectorText?.includes('focus-visible') || rule.selectorText?.includes(':focus'))
            return true;
        }
      } catch {
        /* cross-origin sheets throw SecurityError */
      }
    }
    return false;
  });
  assert.ok(focusVisible, 'stylesheets should include focus-visible or :focus rules');
  checks.push('focus-styles-exist');

  // Dashboard a11y
  const dash = await context.newPage();
  await dash.goto(url);
  await dash.getByText('LOCAL LEDGER', { exact: true }).waitFor();

  const dashButtons = await dash.locator('button').all();
  for (const btn of dashButtons) {
    const text = (await btn.textContent()).trim();
    const label = await btn.getAttribute('aria-label');
    assert.ok(text || label, 'dashboard button must have accessible name');
  }
  checks.push('dashboard-buttons-accessible');

  const colorContrast = await dash.evaluate(() => {
    const bg = getComputedStyle(document.body).backgroundColor;
    const text = getComputedStyle(document.body).color;
    return { bg, text };
  });
  assert.ok(colorContrast.bg !== colorContrast.text, 'body bg and text colors must differ');
  checks.push('color-contrast-basic');

  // Theme toggle preserves structure
  const themeBtn = dash.getByRole('button', { name: 'Toggle light and dark theme' });
  if ((await themeBtn.count()) > 0) {
    await themeBtn.click();
    await dash.waitForFunction(() => document.documentElement.dataset.theme === 'light');
    const lightButtons = await dash.locator('button').count();
    assert.ok(lightButtons > 0, 'light theme preserves interactive elements');
    checks.push('theme-toggle-preserves-structure');
  }

  const result = {
    executed_at: new Date().toISOString(),
    browser: browser.version(),
    checks,
    passed: checks.length,
  };
  fs.mkdirSync(path.join(root, 'docs/evidence'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'docs/evidence/a11y-smoke.json'),
    JSON.stringify(result, null, 2),
  );
  console.log(`Accessibility smoke: ${checks.length} checks passed`);
  console.log(JSON.stringify(result, null, 2));
} finally {
  await browser?.close();
  server.kill();
}

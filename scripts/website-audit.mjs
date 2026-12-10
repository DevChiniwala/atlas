import { chromium } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { staticPreview, root } from './static-preview.mjs';
import { publicPaths } from '../web/publication.mjs';
const server = await staticPreview();
let browser;
const results = [];
const routes = [...publicPaths, '/dashboard/'];
try {
  browser = await chromium.launch({
    ...(process.env.ATLAS_BROWSER_CHANNEL === 'bundled'
      ? {}
      : { channel: process.env.ATLAS_BROWSER_CHANNEL || 'chrome' }),
    headless: true,
  });
  for (const theme of ['dark', 'light']) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      reducedMotion: 'reduce',
    });
    await context.addInitScript((theme) => localStorage.setItem('atlas-theme', theme), theme);
    const page = await context.newPage();
    for (const route of routes) {
      const response = await page.goto(server.url + route);
      assert.equal(response.status(), 200);
      await page.locator('h1').waitFor();
      if (route === '/dashboard/')
        await page.getByText('Fixture mode.', { exact: false }).waitFor();
      const audit = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();
      results.push({
        route,
        theme,
        violations: audit.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          description: v.description,
          nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })),
        })),
        incomplete: audit.incomplete.map((v) => v.id),
      });
    }
    await page.goto(server.url + '/dashboard/');
    for (const tab of ['Graph', 'Verification', 'Settings']) {
      await page.getByRole('button', { name: tab, exact: false }).click();
      const audit = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();
      results.push({
        route: `/dashboard/#${tab}`,
        theme,
        violations: audit.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.map((n) => n.target),
        })),
      });
    }
    await context.close();
  }
  fs.writeFileSync(
    path.join(root, 'docs/evidence/website-axe.json'),
    JSON.stringify(
      { executed_at: new Date().toISOString(), browser: browser.version(), results },
      null,
      2,
    ),
  );
  const blocking = results.flatMap((r) =>
    r.violations
      .filter((v) => ['serious', 'critical'].includes(v.impact))
      .map((v) => ({ route: r.route, theme: r.theme, ...v })),
  );
  console.log(JSON.stringify({ pages: results.length, blocking }, null, 2));
  assert.equal(blocking.length, 0, 'Serious/critical accessibility violations');
} finally {
  await browser?.close();
  await server.close();
}

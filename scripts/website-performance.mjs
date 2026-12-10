import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { staticPreview, root } from './static-preview.mjs';
const server = await staticPreview();
const runs = [];
try {
  for (const preset of ['mobile', 'desktop']) {
    const output = path.join(root, `docs/evidence/lighthouse-${preset}.json`);
    const args = [
      path.join(root, 'node_modules/lighthouse/cli/index.js'),
      server.url,
      '--chrome-flags=--headless',
      '--only-categories=performance,accessibility,best-practices,seo',
      '--output=json',
      `--output-path=${output}`,
      '--quiet',
    ];
    if (preset === 'desktop') args.push('--preset=desktop');
    await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, args, {
        cwd: root,
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      let error = '';
      child.stderr.on('data', (chunk) => (error += chunk));
      child.on('error', reject);
      child.on('close', (code) => (code === 0 ? resolve() : reject(Error(error))));
    });
    const report = JSON.parse(fs.readFileSync(output));
    if (report.runtimeError) throw Error(report.runtimeError.message);
    runs.push({
      preset,
      version: report.lighthouseVersion,
      environment: report.environment,
      settings: report.configSettings,
      categories: Object.fromEntries(
        Object.entries(report.categories).map(([k, v]) => [k, v.score]),
      ),
      metrics: Object.fromEntries(
        [
          'first-contentful-paint',
          'largest-contentful-paint',
          'total-blocking-time',
          'cumulative-layout-shift',
        ].map((key) => [key, report.audits[key]?.numericValue]),
      ),
      warnings: report.runWarnings,
    });
  }
  fs.writeFileSync(
    path.join(root, 'docs/evidence/website-performance.json'),
    JSON.stringify(
      {
        executed_at: new Date().toISOString(),
        scope: 'Single local lab observation per preset; not field p75 or INP evidence',
        runs,
      },
      null,
      2,
    ),
  );
  console.log(
    JSON.stringify(
      runs.map(({ preset, categories, metrics }) => ({ preset, categories, metrics })),
      null,
      2,
    ),
  );
} finally {
  await server.close();
}

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { startEvidence, collectEvidence } from './ci-evidence.mjs';

const commit = 'a'.repeat(40),
  now = Date.parse('2026-12-04T00:00:00Z');
function fixture(run) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-ci-proof-'));
  try {
    fs.mkdirSync(path.join(root, 'docs/evidence'), { recursive: true });
    const report = {
      source_commit: commit,
      source_dirty: false,
      platform: 'linux',
      arch: 'x64',
      sha256: 'b'.repeat(64),
      tested_at: new Date(now + 1000).toISOString(),
      commands: [{ exit_code: 0 }],
      checks: [
        ...Array.from({ length: 14 }, (_, i) => `fixture assertion ${i}`),
        'offline static demo conflict/control with NOT_VERIFIED',
      ],
    };
    const input = path.join(root, 'docs/evidence/package-smoke-linux-amd64.json');
    const save = () => fs.writeFileSync(input, JSON.stringify(report));
    const options = { commit, now: now + 2000, platform: 'linux', arch: 'x64' };
    startEvidence(root, { commit, now });
    save();
    run({ root, report, save, options, input });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
test('fresh native evidence retains its source and exact input hash; existing proof is not overwritten', () =>
  fixture(({ root, options, input }) => {
    const result = collectEvidence(root, 'native-package', options);
    const output = JSON.parse(fs.readFileSync(result.path, 'utf8'));
    assert.equal(output.source_commit, commit);
    assert.equal(output.report.checks.length, 15);
    assert.equal(
      output.original_report_sha256,
      createHash('sha256').update(fs.readFileSync(input)).digest('hex'),
    );
    assert.throws(() => collectEvidence(root, 'native-package', options), /EEXIST/);
    assert.throws(
      () => startEvidence(root, { commit: 'a'.repeat(41), now }),
      /Invalid evidence source commit/,
    );
  }));
test('package evidence from another source or platform is refused', () =>
  fixture(({ root, report, save, options }) => {
    report.source_commit = 'c'.repeat(40);
    save();
    assert.throws(() => collectEvidence(root, 'native-package', options), /source\/platform/);
    report.source_commit = commit;
    report.platform = 'win32';
    save();
    assert.throws(() => collectEvidence(root, 'native-package', options), /source\/platform/);
  }));
test('checked-in historical or failed-command reports cannot become current CI proof', () =>
  fixture(({ root, report, save, options }) => {
    report.tested_at = new Date(now - 1).toISOString();
    save();
    assert.throws(() => collectEvidence(root, 'native-package', options), /Historical/);
    report.tested_at = new Date(now + 1000).toISOString();
    report.commands[0].exit_code = 1;
    save();
    assert.throws(() => collectEvidence(root, 'native-package', options), /commands/);
  }));
test('static proof cannot be labeled Docker execution; publication modes and phase paths are checked', () =>
  fixture(({ root, report, save, options }) => {
    assert.throws(
      () => collectEvidence(root, 'docker-package', options),
      /different execution phase/,
    );
    report.checks[14] =
      'Docker candidate FAIL/PASS with individual PASS and stale landing rejection';
    save();
    assert.equal(collectEvidence(root, 'docker-package', options).phase, 'docker-package');
    assert.throws(
      () => collectEvidence(root, 'native-package', options),
      /different execution phase/,
    );
    const file = path.join(root, 'docs/evidence/publication-local.json');
    fs.writeFileSync(
      file,
      JSON.stringify({
        tested_at: report.tested_at,
        mode: 'public-build-test',
        deployed: false,
        checks: ['fixture metadata'],
      }),
    );
    assert.throws(() => collectEvidence(root, 'publication-local', options), /different phase/);
    fs.writeFileSync(
      file,
      JSON.stringify({
        tested_at: report.tested_at,
        mode: 'local',
        deployed: false,
        checks: ['fixture metadata'],
      }),
    );
    assert.equal(collectEvidence(root, 'publication-local', options).phase, 'publication-local');
    fs.writeFileSync(
      path.join(root, 'docs/evidence/publication-public.json'),
      JSON.stringify({
        tested_at: report.tested_at,
        mode: 'public-build-test',
        deployed: false,
        checks: ['fixture metadata'],
      }),
    );
    assert.equal(collectEvidence(root, 'publication-public', options).phase, 'publication-public');
    assert.throws(() => collectEvidence(root, '../outside', options), /Unsupported evidence phase/);
  }));

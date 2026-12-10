import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { fixtures } from './fixtures.mjs';
import { receiptSummary, summarize } from './metrics.mjs';
const hash = (x) => createHash('sha256').update(JSON.stringify(x)).digest('hex');
test('retained full corpus binds actual measured paths/oracles/receipts and recomputable metrics', () => {
  const report = JSON.parse(
    fs.readFileSync(
      new URL('../docs/evidence/benchmark-verified-v2.json', import.meta.url),
      'utf8',
    ),
  );
  assert.equal(report.schema_version, '2');
  assert.equal(report.completed, true);
  assert.equal(report.expectations_met, true);
  assert.equal(report.rows.length, 24);
  assert.equal(report.provenance.corpus_sha256, hash(fixtures));
  assert.deepEqual(summarize(report.rows), report.summary);
  assert.match(report.configuration.image, /^sha256:[a-f0-9]{64}$/);
  for (const row of report.rows) {
    const f = fixtures.find((f) => f.id === row.id);
    assert.ok(f);
    assert.equal(row.fixture_sha256, hash(f));
    assert.equal(row.git.clean, f.expected.git_clean);
    assert.deepEqual(row.files.overlap, f.expected.overlap);
    assert.equal(row.static.classification, f.expected.classification);
    assert.deepEqual(
      Object.fromEntries(Object.entries(row.oracle).map(([k, v]) => [k, v?.exit_code ?? null])),
      f.expected.oracle,
    );
    assert.match(row.base_sha, /^[a-f0-9]{40}$/);
    assert.ok(row.input_shas.every((id) => /^[a-f0-9]{40}$/.test(id)));
    assert.equal(row.verification.summary.verdict, f.expected.gate);
    const argv = [
      '/usr/local/bin/node',
      '/opt/atlas/node_modules/typescript/bin/tsc',
      '--strict',
      '--noEmit',
      '--ignoreConfig',
      '--target',
      'es2022',
      '--module',
      'nodenext',
      ...[
        ...new Set(
          Object.keys({ ...f.base, ...f.left }).concat(Object.keys({ ...f.base, ...f.right })),
        ),
      ]
        .filter((p) => p.endsWith('.ts'))
        .sort(),
    ];
    assert.deepEqual(
      receiptSummary(row.verification.receipt, {
        tree: row.verification.receipt.report.candidate_tree_oid,
        heads: row.input_shas,
        image: report.configuration.image,
        argv,
      }),
      row.verification.summary,
    );
    if (row.git.clean)
      assert.equal(row.candidate_tree_oid, row.verification.receipt.report.candidate_tree_oid);
  }
});

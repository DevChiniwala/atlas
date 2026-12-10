import test from 'node:test';
import assert from 'node:assert/strict';
import { fixtures } from './fixtures.mjs';
import { changedPaths, overlap, quantile, confusion, receiptSummary } from './metrics.mjs';
import { oracle, options } from './run.mjs';
test('versioned corpus covers positive controls and abstentions with unique stable IDs', () => {
  assert.equal(fixtures.length, 24);
  assert.equal(new Set(fixtures.map((f) => f.id)).size, 24);
  assert.equal(fixtures.filter((f) => f.label === 'contract_conflict').length, 10);
  assert.equal(fixtures.filter((f) => f.label === 'compatible').length, 11);
  assert.equal(fixtures.filter((f) => f.expected.classification === 'UNKNOWN').length, 2);
});
test('NUL path parsing measures overlap without breaking spaces, newlines or Unicode', () => {
  assert.deepEqual(changedPaths('a b\0line\nbreak\0λ.ts\0'), ['a b', 'line\nbreak', 'λ.ts']);
  assert.deepEqual(overlap(['a b', 'λ.ts', 'λ.ts'], ['λ.ts', 'different']), ['λ.ts']);
  assert.throws(() => changedPaths('unterminated'));
});
test('unknowns remain abstentions in coverage and recall; invalid baselines are excluded', () => {
  const rows = [
      { label: 'contract_conflict', p: true },
      { label: 'contract_conflict', p: null },
      { label: 'compatible', p: false },
      { label: 'compatible', p: true },
      { label: 'invalid_baseline', p: true },
      { label: 'unsupported', p: null },
      { label: 'textual_conflict', p: true },
    ],
    m = confusion(rows, (r) => r.p);
  assert.deepEqual([m.tp, m.fp, m.tn, m.fn, m.unknown_positive, m.excluded], [2, 1, 1, 0, 1, 2]);
  assert.equal(m.recall, 2 / 3);
  assert.equal(m.coverage, 4 / 5);
  assert.equal(confusion(rows, (r) => r.p, { contractOnly: true }).eligible, 4);
  assert.equal(confusion([], () => false).precision, null);
});
test('nearest-rank latency quantiles handle empty and invalid samples explicitly', () => {
  assert.equal(quantile([], 0.5), null);
  assert.equal(quantile([3, 1, 2, 4], 0.5), 2);
  assert.equal(quantile([3, 1, 2, 4], 0.95), 4);
  assert.throws(() => quantile([NaN], 0.5));
});
test('strict compiler oracle validates independent generated files and combined mismatch', () => {
  const f = fixtures[0];
  for (const files of [f.base, { ...f.base, ...f.left }, { ...f.base, ...f.right }])
    assert.equal(oracle(files).exit_code, 0);
  const combined = oracle({ ...f.base, ...f.left, ...f.right });
  assert.equal(combined.exit_code, 1);
  assert.ok(combined.diagnostics.some((d) => d.code === 2339));
  assert.equal(oracle({ 'a.ts': 'import {x} from "outside-package";export {x};' }).exit_code, 1);
});
test('PASS summaries require the tested image/tree/inputs and every required check', () => {
  const hash = 'a'.repeat(64),
    r = {
      id: 'synthetic-metadata-only',
      verdict: 'PASS',
      report: {
        candidate_tree_oid: 'tree',
        input_shas: ['left', 'right'],
        classification: 'NO_DETECTED_CONFLICT',
      },
      executor_image_digest: 'sha256:' + hash,
      input_manifest_hash: hash,
      policy_hash: hash,
      receipt_hash: hash,
      checks: [{ name: 'typecheck', argv: ['/typecheck'], status: 'PASS', exit_code: 0 }],
    },
    ctx = { tree: 'tree', heads: ['left', 'right'], image: 'sha256:' + hash, argv: ['/typecheck'] };
  assert.equal(receiptSummary(r, ctx).verdict, 'PASS');
  for (const mutate of [
    (r) => (r.checks = []),
    (r) => (r.checks[0].status = 'NOT_VERIFIED'),
    (r) => (r.checks[0].exit_code = 1),
    (r) => r.report.input_shas.reverse(),
    (r) => (r.report.candidate_tree_oid = 'changed'),
    (r) => (r.executor_image_digest = 'other'),
  ]) {
    const bad = structuredClone(r);
    mutate(bad);
    assert.throws(() => receiptSummary(bad, ctx));
  }
  assert.throws(() => receiptSummary(r, { ...ctx, image: '' }));
});
test('CLI arguments refuse unknown/duplicate options and excessive repetitions', () => {
  assert.equal(options(['--repetitions', '3']).repetitions, 3);
  for (const args of [
    ['--repetitions', '4'],
    ['--repetitions', '0'],
    ['--repetitions', '2', '--repetitions', '1'],
    ['--cases', 'missing'],
    ['--cases', 'rename-field,rename-field'],
    ['--output', 'file.ts'],
    ['--unknown', 'x'],
  ])
    assert.throws(() => options(args));
});

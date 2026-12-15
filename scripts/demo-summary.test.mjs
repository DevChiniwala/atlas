import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { demoSummary } from './demo-summary.mjs';

const fixture = () =>
  JSON.parse(
    fs.readFileSync(new URL('../docs/evidence/offline-demo.json', import.meta.url), 'utf8'),
  );
test('short demo reports the recorded Git-clean break and verified control without logs', () => {
  const d = fixture();
  d.evidence[0].receipt.checks[0].log = 'PRIVATE';
  d.evidence[0].directory = 'PRIVATE';
  const out = demoSummary(d);
  assert.match(out, /CONTRACT_BREAK[\s\S]*consumer\.ts:1\s+TS2339[\s\S]*combined FAIL/);
  assert.match(out, /NO_DETECTED_CONFLICT[\s\S]*keeps userId[\s\S]*combined PASS/);
  assert.match(out, /agent\/a PASS\s+agent\/b PASS/);
  assert.doesNotMatch(out, /PRIVATE|No container/);
});
test('short demo never upgrades a clean preflight or empty checks to PASS', () => {
  const d = fixture();
  for (const row of d.evidence) {
    row.individual_receipts = [];
    row.receipt.verdict = 'NOT_VERIFIED';
    row.receipt.checks = [];
  }
  const out = demoSummary(d);
  assert.doesNotMatch(out, /\bPASS\b/);
  assert.equal(out.match(/combined NOT_VERIFIED/g).length, 2);
  assert.equal(out.match(/Landing blocked/g).length, 2);
  assert.match(out, /No container checks ran/);
  d.evidence[1].receipt.verdict = 'PASS';
  assert.throws(() => demoSummary(d));
});
test('short demo rejects inconsistent receipt or candidate evidence', () => {
  for (const mutate of [
    (r) => (r.report.candidate_tree_oid = '1'.repeat(40)),
    (r) => (r.report.classification = 'UNKNOWN'),
    (r) => (r.checks[0].exit_code = 1),
    (r) => (r.checks[0].status = 'NOT_VERIFIED'),
  ]) {
    const d = fixture();
    mutate(d.evidence[1].receipt);
    assert.throws(() => demoSummary(d));
  }
});

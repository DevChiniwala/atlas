import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';
import { checkBrowserReceipt } from './dashboard-test-session.mjs';

// These values exercise the browser evidence validator only. The Linux CI
// job independently checks an actual Docker receipt through the Go CLI.
function fixture() {
  const receipt = {
    id: 'new',
    verdict: 'PASS',
    receipt_hash: 'a'.repeat(64),
    policy_hash: 'b'.repeat(64),
    executor_image_digest: 'sha256:' + 'c'.repeat(64),
    target_ref: 'refs/heads/atlas/staging',
    target_old_sha: '',
    report: {
      refs: ['refs/heads/agent/a', 'refs/heads/agent/b'],
      classification: 'NO_DETECTED_CONFLICT',
      candidate_tree_oid: 'd'.repeat(40),
      input_shas: ['e'.repeat(40), 'f'.repeat(40)],
    },
    checks: [{ name: 'fixture', argv: ['/bin/true'], status: 'PASS', exit_code: 0 }],
  };
  const expected = { ...structuredClone(receipt), id: 'previous', receipt_hash: '0'.repeat(64) };
  return { expected, job: { state: 'completed', receipt }, saved: structuredClone(receipt) };
}

test('browser proof matches the reviewed candidate and the persisted copy', () => {
  const { expected, job, saved } = fixture();
  const result = checkBrowserReceipt(expected, job, saved);
  assert.equal(result.verdict, 'PASS');
  assert.equal(result.checks, 1);
  assert.equal(result.receipt_hash, saved.receipt_hash);
  assert.ok(!JSON.stringify(result).includes('/bin/true'));
});

test('a completed task or an old receipt never proves browser verification', () => {
  const { expected, job, saved } = fixture();
  for (const state of ['cancelled', 'running', 'failed'])
    assert.throws(() => checkBrowserReceipt(expected, { ...job, state }, saved));
  assert.throws(() => checkBrowserReceipt(expected, { state: 'completed' }, saved));
  for (const verdict of ['NOT_VERIFIED', 'FAIL'])
    assert.throws(() =>
      checkBrowserReceipt(expected, { ...job, receipt: { ...job.receipt, verdict } }, saved),
    );
  assert.throws(() => checkBrowserReceipt(expected, { ...job, receipt: expected }, expected));
  assert.throws(() => checkBrowserReceipt(expected, job, { ...saved, reason: 'changed' }));
  assert.throws(() => checkBrowserReceipt(expected, job, undefined));
});

test('reject drift even if both the browser and saved copy show it', () => {
  for (const mutate of [
    (r) => r.report.input_shas.reverse(),
    (r) => r.report.refs.reverse(),
    (r) => (r.report.candidate_tree_oid = '1'.repeat(40)),
    (r) => (r.report.classification = 'UNKNOWN'),
    (r) => (r.policy_hash = '2'.repeat(64)),
    (r) => (r.executor_image_digest = 'sha256:' + '3'.repeat(64)),
    (r) => (r.target_old_sha = '4'.repeat(40)),
    (r) => (r.target_ref = 'refs/heads/atlas/elsewhere'),
    (r) => (r.checks = []),
    (r) => (r.checks[0].name = 'new'),
    (r) => r.checks[0].argv.push('extra'),
    (r) => (r.checks[0].exit_code = 1),
    (r) => (r.checks[0].status = 'NOT_VERIFIED'),
  ]) {
    const { expected, job } = fixture();
    mutate(job.receipt);
    assert.throws(() => checkBrowserReceipt(expected, job, structuredClone(job.receipt)));
  }
});

test('strict browser CI cannot fall back to offline mode when its evidence is missing', () => {
  const env = { ...process.env };
  delete env.ATLAS_DEMO_EVIDENCE;
  const result = spawnSync(
    process.execPath,
    [path.join(import.meta.dirname, 'web-smoke.mjs'), '--require-verified'],
    { env, encoding: 'utf8', windowsHide: true, timeout: 15000 },
  );
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Set ATLAS_DEMO_EVIDENCE/);
});

test('an environment variable alone cannot authorize a browser verification', () => {
  const result = spawnSync(process.execPath, [path.join(import.meta.dirname, 'web-smoke.mjs')], {
    env: { ...process.env, ATLAS_DEMO_EVIDENCE: 'not-a-real-report.json' },
    encoding: 'utf8',
    windowsHide: true,
    timeout: 15000,
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Use --require-verified/);
});

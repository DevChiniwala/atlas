import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Ajv from 'ajv';
const schema = JSON.parse(
  fs.readFileSync(new URL('./contracts.schema.json', import.meta.url), 'utf8'),
);
const ajv = new Ajv({ strict: false, allErrors: true });
ajv.addSchema(schema);
const validate = ajv.getSchema('urn:atlas:protocol:1#/definitions/receipt');
const evidence = JSON.parse(
  fs.readFileSync(new URL('../../docs/evidence/offline-demo.json', import.meta.url), 'utf8'),
);
test('actual recorded container receipts satisfy versioned protocol', () => {
  for (const row of evidence.evidence)
    for (const receipt of [...row.individual_receipts, row.receipt])
      assert.equal(validate(receipt), true, JSON.stringify(validate.errors));
});
test('current exact-input receipts retain protocol compatibility and execution proof', () => {
  const current = JSON.parse(
    fs.readFileSync(new URL('../../docs/evidence/core-demo-windows.json', import.meta.url), 'utf8'),
  );
  for (const row of current.evidence)
    for (const receipt of [...row.individual_receipts, row.receipt]) {
      assert.equal(validate(receipt), true, JSON.stringify(validate.errors));
      assert.equal(receipt.execution_profile, 'atlas-linux-tmpfs-v1');
      assert.match(receipt.input_manifest_hash, /^[a-f0-9]{64}$/);
    }
});
test('protocol refuses passing receipts with absent or incomplete checks', () => {
  const pass = evidence.evidence.map((r) => r.receipt).find((r) => r.verdict === 'PASS');
  assert.ok(pass, 'requires recorded actual container PASS evidence');
  for (const mutate of [
    (r) => (r.checks = []),
    (r) => (r.checks[0].status = 'NOT_VERIFIED'),
    (r) => (r.checks[0].exit_code = 1),
    (r) => delete r.report.input_shas,
    (r) => (r.target_ref = 'refs/heads/main'),
    (r) => (r.extra = 'unexpected'),
  ]) {
    const invalid = structuredClone(pass);
    mutate(invalid);
    assert.equal(validate(invalid), false);
  }
});
test('policy shape rejects mutable images and missing checks', () => {
  const check = ajv.getSchema('urn:atlas:protocol:1#/definitions/policy');
  assert.equal(check({ version: 1, image: 'node:latest', checks: [] }), false);
  assert.equal(
    check({
      version: 1,
      image: 'sha256:' + 'a'.repeat(64),
      checks: [{ name: 'typecheck', argv: ['/bin/true'], timeout_seconds: 10 }],
    }),
    true,
  );
});
test('graph entity schemas validate correct shapes and reject invalid ones', () => {
  const session = ajv.getSchema('urn:atlas:protocol:1#/definitions/session');
  assert.equal(
    session({
      id: 's1',
      agent: 'claude',
      repo: 'hash',
      worktree: '/tmp/wt',
      branch_ref: 'refs/heads/feat',
      base_sha: 'aaa',
      started_at: '2026-01-01T00:00:00.000Z',
      status: 'active',
    }),
    true,
  );
  assert.equal(
    session({
      id: 's1',
      agent: 'claude',
      repo: 'hash',
      worktree: '/tmp/wt',
      branch_ref: 'refs/heads/feat',
      base_sha: 'aaa',
      started_at: '2026-01-01T00:00:00.000Z',
      status: 'invalid',
    }),
    false,
    'rejects invalid status',
  );
  assert.equal(session({ agent: 'claude' }), false, 'rejects missing required fields');
  const changeset = ajv.getSchema('urn:atlas:protocol:1#/definitions/changeset');
  assert.equal(
    changeset({
      id: 'cs1',
      session_id: 's1',
      base_sha: 'a',
      head_sha: 'b',
      candidate_sha: 'c',
      analyzer_version: 'ts-6',
      content_fingerprint: 'fp',
      created_at: '2026-01-01T00:00:00.000Z',
    }),
    true,
  );
  assert.equal(changeset({ id: 'cs1' }), false, 'rejects incomplete changeset');
  const symbol = ajv.getSchema('urn:atlas:protocol:1#/definitions/graph_symbol');
  assert.equal(
    symbol({
      id: 'sym1',
      changeset_id: 'cs1',
      snapshot: 'left',
      path: 'src/a.ts',
      qualified_name: 'Foo',
      kind: 'interface',
      signature_hash: 'abc',
    }),
    true,
  );
  assert.equal(
    symbol({
      id: 'sym1',
      changeset_id: 'cs1',
      snapshot: 'left',
      path: 'src/a.ts',
      qualified_name: 'Foo',
      kind: 'interface',
      signature_hash: 'abc',
      source_line: 5,
      source_column: 1,
    }),
    true,
    'accepts optional source location',
  );
  assert.equal(symbol({ id: 'sym1' }), false, 'rejects incomplete symbol');
  const edge = ajv.getSchema('urn:atlas:protocol:1#/definitions/graph_edge');
  assert.equal(
    edge({
      id: 'e1',
      changeset_id: 'cs1',
      from_symbol_id: 'sym1',
      to_symbol_id: 'sym2',
      edge_kind: 'reference',
      confidence: 'compiler-bound',
    }),
    true,
  );
  assert.equal(
    edge({
      id: 'e1',
      changeset_id: 'cs1',
      from_symbol_id: 'sym1',
      to_symbol_id: 'sym2',
      edge_kind: 'invalid_kind',
      confidence: 'c',
    }),
    false,
    'rejects invalid edge_kind',
  );
  const decision = ajv.getSchema('urn:atlas:protocol:1#/definitions/decision');
  assert.equal(
    decision({
      id: 'd1',
      receipt_id: 'r1',
      changeset_id: 'cs1',
      contract_path: 'src/a.ts',
      contract_name: 'Foo',
      contract_signature_hash: 'h',
      assessment: 'COMPATIBLE',
      reason: 'ok',
      created_at: '2026-01-01T00:00:00.000Z',
    }),
    true,
  );
  assert.equal(
    decision({
      id: 'd1',
      receipt_id: 'r1',
      changeset_id: 'cs1',
      contract_path: 'src/a.ts',
      contract_name: 'Foo',
      contract_signature_hash: 'h',
      assessment: 'WRONG',
      reason: 'ok',
      created_at: '2026-01-01T00:00:00.000Z',
    }),
    false,
    'rejects invalid assessment',
  );
  const event = ajv.getSchema('urn:atlas:protocol:1#/definitions/event');
  assert.equal(
    event({
      sequence: 1,
      type: 'test.event',
      recorded_at: '2026-01-01T00:00:00.000Z',
      payload: {},
    }),
    true,
  );
  assert.equal(
    event({
      sequence: 0,
      type: 'test.event',
      recorded_at: '2026-01-01T00:00:00.000Z',
      payload: {},
    }),
    false,
    'rejects sequence < 1',
  );
});

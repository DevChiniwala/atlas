import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import Ajv from 'ajv';
const schema = JSON.parse(
  fs.readFileSync(new URL('./config-report.schema.json', import.meta.url), 'utf8'),
);
const validate = new Ajv({ strict: false }).compile(schema);
const summary = {
  schema_version: '1',
  policy_path: '.atlas/config.json',
  status: 'valid',
  policy_hash: 'a'.repeat(64),
  image: 'sha256:' + 'b'.repeat(64),
  required_checks: 2,
  timeouts_seconds: [120, 60],
  approval: 'approved',
  image_status: 'present',
  verification: 'NOT_VERIFIED',
  next_step: 'Inspect the pair.',
  exit_code: 0,
};
test('valid setup never confers a verification verdict or exposes arguments', () => {
  assert.equal(validate(summary), true);
  for (const change of [
    { verification: 'PASS' },
    { verification: 'FAIL' },
    { argv: ['test'] },
    { name: 'check' },
    { image: 'node:latest' },
    { timeouts_seconds: [] },
    { timeouts_seconds: [601] },
    { policy_hash: 'abc' },
    { required_checks: 0 },
  ]) {
    assert.equal(validate({ ...summary, ...change }), false);
  }
});
test('setup diagnostics require a consistent approval, image, operation and exit', () => {
  for (const change of [
    { approval: 'unapproved' },
    { image_status: 'engine_unavailable' },
    { image_status: 'unconfirmed' },
  ]) {
    assert.equal(validate({ ...summary, ...change }), false);
    assert.equal(validate({ ...summary, ...change, exit_code: 3 }), true);
  }
  assert.equal(
    validate({ ...summary, approval: 'unknown', image_status: 'not_checked', exit_code: 4 }),
    true,
  );
  const { policy_hash, image, ...base } = summary;
  const missing = {
    ...base,
    status: 'incomplete',
    approval: 'not_checked',
    image_status: 'not_checked',
    required_checks: 0,
    timeouts_seconds: [],
    exit_code: 2,
  };
  assert.equal(validate(missing), true);
  assert.equal(validate({ ...missing, policy_hash, image }), false);
  assert.equal(validate({ ...missing, status: 'unreadable', exit_code: 4 }), true);
  assert.equal(validate({ ...missing, status: 'missing', exit_code: 0 }), false);
});

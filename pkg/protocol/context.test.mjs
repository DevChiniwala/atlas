import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Ajv from 'ajv';
const ajv = new Ajv({ strict: false });
ajv.addSchema(
  JSON.parse(fs.readFileSync(new URL('./context.schema.json', import.meta.url), 'utf8')),
);
test('actual CLI context capture validates with untrusted evidence only', () => {
  const fixture = JSON.parse(
    fs.readFileSync(new URL('../../docs/evidence/context-smoke.json', import.meta.url), 'utf8'),
  );
  const validate = ajv.getSchema('urn:atlas:context:1#/definitions/run');
  assert.equal(validate(fixture.capture), true, JSON.stringify(validate.errors));
  for (const change of [
    (r) => (r.response.status = 'PASS'),
    (r) => (r.response.evidence[0].trust_level = 'trusted'),
    (r) => (r.request.snapshot_sha = 'branch'),
    (r) => (r.response.extra = 'approval'),
  ]) {
    const invalid = structuredClone(fixture.capture);
    change(invalid);
    assert.equal(validate(invalid), false);
  }
  assert.equal(fixture.receipt_verdict, 'NOT_VERIFIED');
  assert.ok(fixture.remote_tools_called.every((n) => n === 'opencrawl_search_v1'));
});

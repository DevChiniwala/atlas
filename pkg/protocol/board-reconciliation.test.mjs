import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Ajv from 'ajv';
const ajv = new Ajv({ strict: false });
ajv.addSchema(
  JSON.parse(
    fs.readFileSync(new URL('./board-reconciliation.schema.json', import.meta.url), 'utf8'),
  ),
);
test('actual CLI read previews and observations conform without delivery or gate authority', () => {
  const evidence = JSON.parse(
      fs.readFileSync(new URL('../../docs/evidence/reconcile-smoke.json', import.meta.url), 'utf8'),
    ),
    preview = ajv.getSchema('urn:atlas:board-reconciliation:1#/definitions/preview'),
    validate = ajv.getSchema('urn:atlas:board-reconciliation:1#/definitions/observation');
  assert.equal(preview(evidence.read_preview), true, JSON.stringify(preview.errors));
  for (const o of evidence.observations) {
    assert.equal(validate(o), true, JSON.stringify(validate.errors));
    const invalid = structuredClone(o);
    invalid.status = 'PASS';
    assert.equal(validate(invalid), false);
  }
  for (const change of [
    (o) => (o.trust_level = 'verified'),
    (o) => (o.matching_message_ids = []),
    (o) => (o.preview.tool_name = 'board_post'),
    (o) => (o.partial = 'false'),
    (o) => (o.preview.arguments.limit = 50),
  ]) {
    const o = structuredClone(
      evidence.observations.find((o) => o.status === 'MATCH_OBSERVED' && o.partial),
    );
    change(o);
    assert.equal(validate(o), false);
  }
  assert.equal(evidence.unknown.state, 'OUTCOME_UNKNOWN');
  assert.equal(evidence.receipt_verdict, 'NOT_VERIFIED');
  assert.ok(
    evidence.tools_called.every((t) => ['board_post', 'board_list', 'board_read'].includes(t)),
  );
});

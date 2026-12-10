import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Ajv from 'ajv';
const ajv = new Ajv({ strict: false });
ajv.addSchema(JSON.parse(fs.readFileSync(new URL('./board.schema.json', import.meta.url), 'utf8')));
test('actual local board CLI records satisfy the versioned protocol without gate authority', () => {
  const evidence = JSON.parse(
    fs.readFileSync(new URL('../../docs/evidence/board-smoke.json', import.meta.url), 'utf8'),
  );
  for (const [kind, value] of [
    ['plan', evidence.preview],
    ['prepared', evidence.prepared],
    ['status', evidence.acknowledged],
    ['status', evidence.unknown],
  ]) {
    const validate = ajv.getSchema(`urn:atlas:board:1#/definitions/${kind}`);
    assert.equal(validate(value), true, JSON.stringify(validate.errors));
  }
  const validate = ajv.getSchema('urn:atlas:board:1#/definitions/status');
  for (const change of [
    (r) => (r.state = 'PASS'),
    (r) => (r.prepared.plan.visibility = 'private'),
    (r) => (r.prepared.plan.arguments.posts[0].follow = true),
    (r) => delete r.remote_message_id,
  ]) {
    const invalid = structuredClone(evidence.acknowledged);
    change(invalid);
    assert.equal(validate(invalid), false);
  }
  assert.equal(evidence.receipt_verdict, 'NOT_VERIFIED');
  assert.ok(evidence.tools_called.every((t) => t === 'board_post'));
});

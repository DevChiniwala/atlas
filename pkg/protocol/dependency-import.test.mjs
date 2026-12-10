import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Ajv from 'ajv';
const schema = JSON.parse(
  fs.readFileSync(new URL('./dependency-import.schema.json', import.meta.url), 'utf8'),
);
const ajv = new Ajv({ strict: false });
ajv.addSchema(schema);
test('dependency import plans reject executable selections and unknown fields', () => {
  const validate = ajv.getSchema('urn:atlas:dependency-import:1#/definitions/plan');
  const plan = {
    schema_version: '1',
    source_root: 'node_modules',
    destination: 'vendor/atlas-deps/reviewed',
    packages: [{ name: '@fixture/types', declarations: ['index.d.ts'] }],
  };
  assert.equal(validate(plan), true, JSON.stringify(validate.errors));
  for (const mutate of [
    (p) => (p.packages[0].declarations = ['index.js']),
    (p) => (p.packages[0].declarations = []),
    (p) => (p.command = 'npm install'),
    (p) => (p.destination = 'node_modules'),
    (p) => (p.packages = []),
  ]) {
    const invalid = structuredClone(plan);
    mutate(invalid);
    assert.equal(validate(invalid), false);
  }
});
test('recorded CLI import reports satisfy the versioned schema', () => {
  const evidence = JSON.parse(
    fs.readFileSync(new URL('../../docs/evidence/import-session.json', import.meta.url), 'utf8'),
  );
  const validate = ajv.getSchema('urn:atlas:dependency-import:1#/definitions/report');
  assert.equal(evidence.import_reports.length, 2);
  for (const report of evidence.import_reports) {
    assert.equal(validate(report), true, JSON.stringify(validate.errors));
    assert.equal(report.applied, true);
    assert.ok(report.files.some((f) => f.path.endsWith('/LICENSE')));
    assert.ok(report.files.every((f) => !f.path.endsWith('.js') && !f.path.includes('.env')));
    const bad = structuredClone(report);
    bad.bundle_sha256 = 'wrong';
    assert.equal(validate(bad), false);
  }
});

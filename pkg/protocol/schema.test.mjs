import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import Ajv from 'ajv';
const schema=JSON.parse(fs.readFileSync(new URL('./contracts.schema.json',import.meta.url),'utf8'));
const ajv=new Ajv({strict:false,allErrors:true});ajv.addSchema(schema);
const validate=ajv.getSchema('urn:atlas:protocol:1#/definitions/receipt');
const evidence=JSON.parse(fs.readFileSync(new URL('../../docs/evidence/offline-demo.json',import.meta.url),'utf8'));
test('actual recorded container receipts satisfy versioned protocol',()=>{for(const row of evidence.evidence)for(const receipt of [...row.individual_receipts,row.receipt])assert.equal(validate(receipt),true,JSON.stringify(validate.errors))});
test('protocol refuses passing receipts with absent or incomplete checks',()=>{const pass=evidence.evidence.map(r=>r.receipt).find(r=>r.verdict==='PASS');assert.ok(pass,'requires recorded actual container PASS evidence');for(const mutate of [r=>r.checks=[],r=>r.checks[0].status='NOT_VERIFIED',r=>r.checks[0].exit_code=1,r=>delete r.report.input_shas,r=>r.target_ref='refs/heads/main',r=>r.extra='unexpected']){const invalid=structuredClone(pass);mutate(invalid);assert.equal(validate(invalid),false)}});
test('policy shape rejects mutable images and missing checks',()=>{const check=ajv.getSchema('urn:atlas:protocol:1#/definitions/policy');assert.equal(check({version:1,image:'node:latest',checks:[]}),false);assert.equal(check({version:1,image:'sha256:'+'a'.repeat(64),checks:[{name:'typecheck',argv:['/bin/true'],timeout_seconds:10}]}),true)});

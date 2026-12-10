import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compare, analyze } from './worker.mjs';
const base = { 'auth.ts': 'export interface AuthResponse { userId: string }' };
const right = {
  ...base,
  'consumer.ts':
    "import type {AuthResponse} from './auth'; export const get = (r:AuthResponse) => r.userId;",
};
test('two individually green branches have a Git-clean cross-file contract break', () => {
  const left = { 'auth.ts': 'export interface AuthResponse { subjectId: string }' };
  const r = compare({ base, left, right, candidate: { ...right, ...left } });
  assert.equal(r.classification, 'CONTRACT_BREAK');
  assert.equal(r.states.left.diagnostics.length, 0);
  assert.equal(r.states.right.diagnostics.length, 0);
  assert.match(r.introduced[0].message, /userId/);
  assert.equal(r.changes[0].consumers[0].from.path, 'consumer.ts');
});
test('backward compatible addition does not produce a conflict', () => {
  const left = {
    'auth.ts': 'export interface AuthResponse { userId: string; subjectId?: string }',
  };
  assert.equal(
    compare({ base, left, right, candidate: { ...right, ...left } }).classification,
    'NO_DETECTED_CONFLICT',
  );
});
test('missing dependency cannot yield a clean result', () => {
  const bad = { 'a.ts': "import {x} from 'missing'; export const y=x;" };
  assert.equal(
    compare({ base: bad, left: bad, right: bad, candidate: bad }).classification,
    'UNKNOWN',
  );
});
test('unsupported configuration is explicit', () => {
  const files = { ...base, 'tsconfig.json': '{"extends":"../../private.json"}' };
  assert.equal(
    compare({ base: files, left: files, right: files, candidate: files }).classification,
    'UNKNOWN',
  );
});
test('references identify exact enclosing declarations and module scope deterministically', () => {
  const files = {
    ...base,
    'consumer.ts':
      "import type {AuthResponse} from './auth';\nexport function first(){return 1;}\nexport function second(r:AuthResponse){return r.userId;}\nfunction hidden(r:AuthResponse){return r.userId;}\n",
  };
  const result = analyze(files),
    refs = result.dependencies.filter((d) => d.to.name === 'AuthResponse');
  assert.ok(refs.some((d) => d.from.name === 'second'));
  assert.ok(refs.some((d) => d.from.name === 'hidden'));
  assert.ok(refs.some((d) => d.from.name === '<module>'));
  assert.ok(!refs.some((d) => d.from.name === 'first'));
  const keys = new Set([...result.symbols, ...result.scopes].map((s) => s.symbol_key));
  for (const d of refs) {
    assert.ok(keys.has(d.from.symbol_key));
    assert.ok(keys.has(d.to.symbol_key));
  }
  assert.deepEqual(analyze(files), result);
});

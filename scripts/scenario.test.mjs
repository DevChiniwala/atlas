import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
const source = ts.transpileModule(
  fs.readFileSync(new URL('../web/app/experience/scenario.ts', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.ESNext } },
).outputText;
const { scenarioAt, landingEligible, scenarioReducer } = await import(
  'data:text/javascript;base64,' + Buffer.from(source).toString('base64')
);
test('only a matching passing sample receipt permits eligibility', () => {
  for (let scene = 0; scene < 6; scene++)
    assert.equal(landingEligible(scenarioAt(scene)), scene === 5);
  const pass = scenarioAt(5);
  assert.equal(landingEligible({ ...pass, tree: 'changed-input' }), false);
  assert.equal(landingEligible({ ...pass, receipt: null }), false);
  assert.equal(landingEligible({ ...pass, receipt: { ...pass.receipt, exit: 1 } }), false);
});
test('repair invalidates previous receipt; replay resets all authorization evidence', () => {
  const repaired = scenarioReducer(scenarioAt(3), { type: 'go', scene: 4 });
  assert.equal(repaired.receipt, null);
  assert.equal(landingEligible(repaired), false);
  const replay = scenarioReducer(scenarioAt(5), { type: 'play' });
  assert.equal(replay.scene, 0);
  assert.equal(replay.receipt, null);
});
test('playback stops at the final scene and paused ticks do nothing', () => {
  let state = scenarioReducer(scenarioAt(0), { type: 'play' });
  for (let i = 0; i < 5; i++) state = scenarioReducer(state, { type: 'tick' });
  assert.equal(state.scene, 5);
  assert.equal(state.playing, false);
  assert.deepEqual(scenarioReducer(state, { type: 'tick' }), state);
  assert.equal(scenarioAt(Number.NaN).scene, 0);
});

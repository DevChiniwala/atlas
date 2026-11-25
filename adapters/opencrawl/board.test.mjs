import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {postRisk, postVerification, enrichTask, attachDecisions} from './board.mjs';

function tmpRepo(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-board-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  return dir;
}

function writeConfig(dir, config) {
  const atlasDir = path.join(dir, '.atlas');
  fs.mkdirSync(atlasDir, {recursive: true});
  fs.writeFileSync(path.join(atlasDir, 'opencrawl.json'), JSON.stringify(config));
}

test('postRisk returns not-connected when no config', async t => {
  const dir = tmpRepo(t);
  const result = await postRisk(dir, [{scope: 'file:a.ts', agents: ['a', 'b'], operation: 'modify'}]);
  assert.equal(result.posted, false);
  assert.match(result.reason, /not connected/);
});

test('postRisk returns not-connected when status is unverified', async t => {
  const dir = tmpRepo(t);
  writeConfig(dir, {endpoint: 'https://example.com/mcp', status: 'unverified'});
  const result = await postRisk(dir, [{scope: 'file:a.ts', agents: ['a'], operation: 'modify'}]);
  assert.equal(result.posted, false);
  assert.match(result.reason, /not connected/);
});

test('postVerification returns not-connected without config', async t => {
  const dir = tmpRepo(t);
  const result = await postVerification(dir, {id: 'r1', verdict: 'PASS', report: {classification: 'CLEAN_MERGE'}});
  assert.equal(result.posted, false);
  assert.match(result.reason, /not connected/);
});

test('enrichTask returns not-connected without config', async t => {
  const dir = tmpRepo(t);
  const result = await enrichTask(dir, 'Refactor auth');
  assert.equal(result.enriched, false);
  assert.match(result.reason, /not connected/);
});

test('attachDecisions returns prior decisions', async t => {
  const dir = tmpRepo(t);
  writeConfig(dir, {endpoint: 'https://example.com/mcp', status: 'verified'});
  const decisions = [
    {ID: 'd1', Assessment: 'COMPATIBLE', Reason: 'signatures match', CurrentHash: 'abc', DecisionHash: 'abc'},
    {ID: 'd2', Assessment: 'COMPATIBLE', Reason: 'old decision', CurrentHash: 'xyz', DecisionHash: 'abc'},
  ];
  const result = await attachDecisions(dir, 'src/auth.ts', 'AuthService', decisions);
  assert.equal(result.attached, true);
  assert.equal(result.prior_decisions.length, 2);
  assert.equal(result.prior_decisions[0].stale, false);
  assert.equal(result.prior_decisions[1].stale, true);
});

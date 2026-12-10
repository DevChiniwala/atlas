import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { postRisk, postVerification, enrichTask, attachDecisions } from './board.mjs';

function tmpRepo(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-board-'));
  execFileSync('git', ['init', dir], { stdio: 'ignore' });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function writeConfig(dir, config) {
  const atlasDir = path.join(dir, '.git', 'atlas', 'connections');
  fs.mkdirSync(atlasDir, { recursive: true });
  fs.writeFileSync(
    path.join(atlasDir, 'opencrawl.json'),
    JSON.stringify({ version: 1, checked_at: new Date().toISOString(), ...config }),
  );
}

test('postRisk returns not-connected when no config', async (t) => {
  const dir = tmpRepo(t);
  const result = await postRisk(dir, [
    { scope: 'file:a.ts', agents: ['a', 'b'], operation: 'modify' },
  ]);
  assert.equal(result.posted, false);
  assert.match(result.reason, /not connected/);
});

test('postRisk returns not-connected when status is unverified', async (t) => {
  const dir = tmpRepo(t);
  writeConfig(dir, { endpoint: 'https://example.com/mcp', status: 'unverified' });
  const result = await postRisk(dir, [{ scope: 'file:a.ts', agents: ['a'], operation: 'modify' }]);
  assert.equal(result.posted, false);
  assert.match(result.reason, /not connected/);
});

test('postVerification returns not-connected without config', async (t) => {
  const dir = tmpRepo(t);
  const result = await postVerification(dir, {
    id: 'r1',
    verdict: 'PASS',
    report: { classification: 'CLEAN_MERGE' },
  });
  assert.equal(result.posted, false);
  assert.match(result.reason, /not connected/);
});

test('enrichTask returns not-connected without config', async (t) => {
  const dir = tmpRepo(t);
  const result = await enrichTask(dir, 'Refactor auth');
  assert.equal(result.enriched, false);
  assert.match(result.reason, /not connected/);
});

function mockMCP(
  t,
  {
    calls = [],
    tools = [
      {
        name: 'opencrawl_search_v1',
        inputSchema: {
          type: 'object',
          properties: { query: { type: 'string' } },
          required: ['query'],
        },
      },
    ],
  } = {},
) {
  return new Promise((resolve) => {
    const server = http.createServer(async (req, res) => {
      calls.push(req.method);
      if (req.method !== 'POST') {
        res.writeHead(405).end();
        return;
      }
      let raw = '';
      for await (const b of req) raw += b;
      const request = JSON.parse(raw);
      if (!('id' in request)) {
        res.writeHead(202).end();
        return;
      }
      let result;
      if (request.method === 'initialize')
        result = {
          protocolVersion: request.params.protocolVersion,
          capabilities: { tools: {} },
          serverInfo: { name: 'mock', version: '1' },
        };
      else if (request.method === 'tools/list') result = { tools };
      else result = { content: [{ type: 'text', text: 'mock search result' }] };
      res
        .writeHead(200, { 'content-type': 'application/json' })
        .end(JSON.stringify({ jsonrpc: '2.0', id: request.id, result }));
    });
    server.listen(0, '127.0.0.1', () => {
      t.after(() => {
        server.closeAllConnections();
        server.close();
      });
      resolve(`http://127.0.0.1:${server.address().port}/mcp`);
    });
  });
}

test('postRisk with configured server returns authorization gate without a payload', async (t) => {
  const endpoint = await mockMCP(t, {
    tools: [
      {
        name: 'opencrawl_search_v1',
        inputSchema: {
          type: 'object',
          properties: { query: { type: 'string' } },
          required: ['query'],
        },
      },
      {
        name: 'opencrawl_post_v1',
        inputSchema: {
          type: 'object',
          properties: { message: { type: 'string' } },
          required: ['message'],
        },
      },
    ],
  });
  const dir = tmpRepo(t);
  writeConfig(dir, { endpoint, status: 'verified' });
  const result = await postRisk(dir, [
    { scope: 'file:a.ts', agents: ['a', 'b'], operation: 'modify' },
  ]);
  assert.equal(result.posted, false);
  assert.match(result.reason, /explicit authorization/);
  assert.equal(result.payload, undefined);
});

test('postVerification with configured server returns authorization gate without a payload', async (t) => {
  const endpoint = await mockMCP(t, {
    tools: [
      {
        name: 'opencrawl_search_v1',
        inputSchema: {
          type: 'object',
          properties: { query: { type: 'string' } },
          required: ['query'],
        },
      },
      {
        name: 'opencrawl_post_v1',
        inputSchema: {
          type: 'object',
          properties: { message: { type: 'string' } },
          required: ['message'],
        },
      },
    ],
  });
  const dir = tmpRepo(t);
  writeConfig(dir, { endpoint, status: 'verified' });
  const result = await postVerification(dir, {
    id: 'r1',
    verdict: 'PASS',
    report: { classification: 'CLEAN_MERGE' },
  });
  assert.equal(result.posted, false);
  assert.match(result.reason, /explicit authorization/);
  assert.equal(result.payload, undefined);
});

test('enrichTask with configured server directs callers to explicit consent', async (t) => {
  const endpoint = await mockMCP(t);
  const dir = tmpRepo(t);
  writeConfig(dir, { endpoint, status: 'verified' });
  const result = await enrichTask(dir, 'Refactor auth module');
  assert.equal(result.enriched, false);
  assert.equal(result.context, undefined);
  assert.match(result.reason, /explicit sharing consent/);
});

test('postRisk cannot infer remote availability without authorization', async (t) => {
  const endpoint = await mockMCP(t);
  const dir = tmpRepo(t);
  writeConfig(dir, { endpoint, status: 'verified' });
  const result = await postRisk(dir, [{ scope: 'file:a.ts', agents: ['a'], operation: 'modify' }]);
  assert.equal(result.posted, false);
  assert.match(result.reason, /explicit authorization/);
});

test('attachDecisions returns prior decisions', async (t) => {
  const dir = tmpRepo(t);
  writeConfig(dir, { endpoint: 'https://example.com/mcp', status: 'verified' });
  const decisions = [
    {
      ID: 'd1',
      Assessment: 'COMPATIBLE',
      Reason: 'signatures match',
      CurrentHash: 'abc',
      DecisionHash: 'abc',
    },
    {
      ID: 'd2',
      Assessment: 'COMPATIBLE',
      Reason: 'old decision',
      CurrentHash: 'xyz',
      DecisionHash: 'abc',
    },
  ];
  const result = await attachDecisions(dir, 'src/auth.ts', 'AuthService', decisions);
  assert.equal(result.attached, true);
  assert.equal(result.prior_decisions.length, 2);
  assert.equal(result.prior_decisions[0].stale, false);
  assert.equal(result.prior_decisions[1].stale, true);
});

// Compatibility callbacks have no task/query/destination-bound consent. Even
// an earlier successful connection must not authorize discovery or retrieval.
for (const [name, invoke] of [
  [
    'postRisk',
    (dir) =>
      postRisk(dir, [
        { scope: 'private-scope-canary', agents: ['private-agent-canary'], operation: 'modify' },
      ]),
  ],
  [
    'postVerification',
    (dir) =>
      postVerification(dir, {
        id: 'private-receipt-canary',
        verdict: 'PASS',
        reason: 'private-reason-canary',
      }),
  ],
  ['enrichTask', (dir) => enrichTask(dir, 'private-task-canary')],
]) {
  test(`legacy ${name} cannot contact a configured endpoint or echo input`, async (t) => {
    const calls = [];
    const endpoint = await mockMCP(t, {
      calls,
      tools: [{ name: 'opencrawl_post_v1', inputSchema: { type: 'object' } }],
    });
    const dir = tmpRepo(t);
    writeConfig(dir, { endpoint, status: 'verified' });
    const result = await invoke(dir);
    assert.deepEqual(calls, [], 'legacy callback contacted the endpoint without scoped consent');
    assert.ok(result.posted === false || result.enriched === false);
    assert.match(result.reason, /explicit/);
    assert.doesNotMatch(JSON.stringify(result), /private-.*-canary/);
  });
}

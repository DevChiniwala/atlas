import { test } from 'node:test';
import assert from 'node:assert/strict';
import { endpointURL } from './client.mjs';
import { loadConfig } from './state.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

test('credential-bearing endpoints are rejected without disclosure', () => {
  for (const endpoint of [
    'https://user:PRIVATE@example.com',
    'https://example.com/?token=PRIVATE',
    'https://example.com/?',
    'https://example.com/#PRIVATE',
    'http://example.com',
  ]) {
    assert.throws(
      () => endpointURL(endpoint),
      (e) => !e.message.includes('PRIVATE'),
    );
  }
});
test('private connector state is shared by linked worktrees; legacy tracked state ignored', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-connection-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const repo = path.join(root, 'repo'),
    linked = path.join(root, 'linked');
  const git = (...a) => execFileSync('git', a, { stdio: 'pipe' });
  git('init', repo);
  git(
    '-C',
    repo,
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.invalid',
    'commit',
    '--allow-empty',
    '-m',
    'base',
  );
  git('-C', repo, 'worktree', 'add', '-b', 'linked', linked);
  fs.mkdirSync(path.join(repo, '.atlas'));
  fs.writeFileSync(
    path.join(repo, '.atlas', 'opencrawl.json'),
    JSON.stringify({ endpoint: 'https://user:PRIVATE@example.com', status: 'verified' }),
  );
  assert.equal(loadConfig(repo), null);
  const dir = path.join(repo, '.git', 'atlas', 'connections');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'opencrawl.json'),
    JSON.stringify({
      version: 1,
      status: 'verified',
      endpoint: 'https://example.com/mcp',
      checked_at: new Date().toISOString(),
    }),
  );
  assert.equal(loadConfig(linked).endpoint, 'https://example.com/mcp');
  fs.writeFileSync(
    path.join(dir, 'opencrawl.json'),
    JSON.stringify({
      version: 1,
      status: 'verified',
      endpoint: 'https://example.com/?token=PRIVATE',
      checked_at: new Date().toISOString(),
    }),
  );
  assert.equal(loadConfig(linked), null);
});

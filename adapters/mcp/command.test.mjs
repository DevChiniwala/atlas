import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  atlasCommand,
  validBranches,
  validBranch,
  validId,
  validTitle,
  validStatus,
} from './command.mjs';

test('MCP accepts object reports from successful and expected negative CLI exits', async () => {
  for (const exit of [0, 1, 3]) {
    const stdout = JSON.stringify({
      schema_version: '1',
      verdict: exit === 0 ? 'PASS' : exit === 1 ? 'FAIL' : 'NOT_VERIFIED',
    });
    const executor = async (binary, args, options) => {
      assert.equal(binary, 'trusted-atlas');
      assert.deepEqual(args, ['--repo', '/project with spaces', 'verify', 'agent/a', 'agent/b']);
      assert.equal(options.timeout, 12345);
      assert.ok(options.maxBuffer > 0);
      if (exit)
        throw Object.assign(new Error('private diagnostic'), {
          code: exit,
          stdout,
        });
      return { stdout };
    };
    const result = await atlasCommand(
      'trusted-atlas',
      '/project with spaces',
      ['verify', 'agent/a', 'agent/b'],
      { timeout: 12345, executor },
    );
    assert.equal(result.isError, undefined);
    assert.deepEqual(result.structuredContent, JSON.parse(stdout));
    assert.equal(result.content[0].text, stdout);
  }
});

test('MCP refuses malformed and nonobject JSON without returning raw process output', async () => {
  for (const stdout of [
    '',
    'private-token-sentinel',
    '{',
    'null',
    '[]',
    'true',
    '42',
    '"private-token-sentinel"',
    '{} {}',
    undefined,
  ]) {
    for (const exit of [0, 1, 3]) {
      const executor = async () => {
        if (exit)
          throw Object.assign(new Error('private stderr'), {
            code: exit,
            stdout,
          });
        return { stdout };
      };
      const result = await atlasCommand('atlas', '/repo', ['status'], {
        executor,
      });
      assert.equal(result.isError, true);
      assert.equal(result.structuredContent, undefined);
      assert.equal(result.content[0].text, 'ATLAS returned an invalid JSON report');
      assert.ok(!JSON.stringify(result).includes('private'));
    }
  }
});

test('MCP execution failures never become reports even when stdout claims PASS', async () => {
  for (const failure of [
    { code: 2 },
    { code: 4 },
    { code: 'ENOENT' },
    { code: 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER' },
    { killed: true, signal: 'SIGTERM' },
  ]) {
    const executor = async () => {
      throw Object.assign(new Error('private-token-sentinel'), failure, {
        stdout: '{"verdict":"PASS"}',
      });
    };
    const result = await atlasCommand('atlas', '/repo', ['verify', 'a', 'b'], {
      executor,
    });
    assert.equal(result.isError, true);
    assert.equal(result.structuredContent, undefined);
    assert.equal(result.content[0].text, 'ATLAS execution unavailable');
  }
});

test('validBranch accepts valid single branches and rejects invalid ones', () => {
  for (const s of ['main', 'agent/a', 'refs/heads/feature', 'feature.v2', 'a'.repeat(256)])
    assert.equal(validBranch(s), true, s);
  for (const s of ['--repo', 'a/../b', 'a//b', '', 'a'.repeat(257), null, 42])
    assert.equal(validBranch(s), false, String(s));
});

test('validId accepts safe identifiers and rejects injection attempts', () => {
  for (const s of ['abc123', 'task_1', 'receipt-id-99', 'A'.repeat(128)])
    assert.equal(validId(s), true, s);
  for (const s of ['', 'a'.repeat(129), 'a/b', 'a b', '../etc', null, 42, 'a;rm'])
    assert.equal(validId(s), false, String(s));
});

test('validTitle accepts non-empty strings up to 256 chars', () => {
  assert.equal(validTitle('Fix auth bug'), true);
  assert.equal(validTitle('x'), true);
  assert.equal(validTitle('a'.repeat(256)), true);
  assert.equal(validTitle(''), false);
  assert.equal(validTitle('a'.repeat(257)), false);
  assert.equal(validTitle(null), false);
  assert.equal(validTitle(42), false);
});

test('validStatus accepts only the four task states', () => {
  for (const s of ['open', 'in_progress', 'completed', 'failed'])
    assert.equal(validStatus(s), true, s);
  for (const s of ['pending', 'done', 'OPEN', '', null, 42])
    assert.equal(validStatus(s), false, String(s));
});

test('MCP branch arguments reject dot components, options and extra fields', () => {
  for (const left of ['agent/a', 'refs/heads/agent-b', 'feature.v2', 'a'.repeat(256)])
    assert.equal(validBranches({ left, right: 'main' }), true);
  for (const left of [
    '--repo',
    'a/../../secret',
    'a/./b',
    'a/../b',
    'a//b',
    'a/',
    'a..b',
    '',
    'a'.repeat(257),
    'a;command',
    'a\nmain',
    42,
    null,
  ])
    assert.equal(validBranches({ left, right: 'main' }), false, String(left));
  for (const args of [null, [], 'a', {}, { left: 'a' }, { left: 'a', right: 'b', command: 'land' }])
    assert.equal(validBranches(args), false);
});

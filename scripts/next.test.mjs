import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { runNext } from './next.mjs';
test('build/dev disable telemetry in the child without mutating parent preferences', async () => {
  const before = process.env.NEXT_TELEMETRY_DISABLED;
  for (const mode of ['build', 'dev']) {
    let invocation;
    const code = await runNext([mode], {
      spawnProcess: (...args) => {
        invocation = args;
        const child = new EventEmitter();
        child.kill = () => {};
        queueMicrotask(() => child.emit('exit', 0));
        return child;
      },
    });
    assert.equal(code, 0);
    assert.equal(invocation[0], process.execPath);
    assert.equal(invocation[2].env.NEXT_TELEMETRY_DISABLED, '1');
    assert.equal(invocation[2].stdio, 'inherit');
    assert.equal(process.env.NEXT_TELEMETRY_DISABLED, before);
  }
  assert.throws(() => runNext(['telemetry', 'enable']));
});
test('exit, spawn errors and interruption propagate while signal handlers are removed', async () => {
  const before = process.listeners('SIGINT');
  let child;
  const start = () =>
    runNext(['build'], {
      spawnProcess: () => {
        child = new EventEmitter();
        child.kill = (signal) => {
          assert.equal(signal, 'SIGINT');
          queueMicrotask(() => child.emit('exit', null, signal));
        };
        return child;
      },
    });
  let pending = start();
  child.emit('exit', 7);
  assert.equal(await pending, 7);
  assert.deepEqual(process.listeners('SIGINT'), before);
  pending = start();
  child.emit('error', Error('fixture spawn failure'));
  await assert.rejects(pending, /fixture spawn failure/);
  assert.deepEqual(process.listeners('SIGINT'), before);
  pending = start();
  const handler = process.listeners('SIGINT').find((fn) => !before.includes(fn));
  assert.ok(handler);
  handler();
  assert.equal(await pending, 130);
  assert.deepEqual(process.listeners('SIGINT'), before);
});

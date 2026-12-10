import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { sourceContext } from './run.mjs';
test('an extracted runtime inside another repository cannot inherit its source provenance', (t) => {
  const base = fs.realpathSync(os.tmpdir()),
    root = fs.mkdtempSync(path.join(base, 'atlas-bench-provenance-')),
    env = { ...process.env };
  for (const key of Object.keys(env)) if (key.startsWith('GIT_')) delete env[key];
  Object.assign(env, {
    GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : os.devNull,
    GIT_CONFIG_NOSYSTEM: '1',
  });
  t.after(() => {
    assert.equal(path.dirname(fs.realpathSync(root)), base);
    assert.ok(!fs.lstatSync(root).isSymbolicLink());
    fs.rmSync(root, { recursive: true, force: true });
  });
  const git = (...args) => {
    const r = spawnSync('git', args, { cwd: root, env, encoding: 'utf8', windowsHide: true });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  git('init', '-b', 'main');
  fs.writeFileSync(path.join(root, 'file'), 'fixture');
  git('add', '.');
  git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@atlas.invalid', 'commit', '-m', 'base');
  const head = git('rev-parse', 'HEAD');
  assert.deepEqual(
    sourceContext(root, env),
    { source_commit: head, source_dirty: false },
    JSON.stringify({
      root,
      real: fs.realpathSync(root),
      inside: git('rev-parse', '--is-inside-work-tree'),
      prefix: git('rev-parse', '--show-prefix'),
      top: git('rev-parse', '--show-toplevel'),
    }),
  );
  if (process.platform === 'win32')
    assert.deepEqual(sourceContext(root.toUpperCase(), env), {
      source_commit: head,
      source_dirty: false,
    });
  const nested = path.join(root, 'runtime');
  fs.mkdirSync(nested);
  assert.deepEqual(sourceContext(nested, env), { source_commit: null, source_dirty: null });
});

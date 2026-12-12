// Fixed-size end-to-end timing probe. No model, Docker, policy changes or live repository inputs.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fixtures } from './fixtures.mjs';
import { fixtureEnvironment, sourceContext } from './run.mjs';

const root = path.resolve(import.meta.dirname, '..');
const atlas = path.join(root, 'bin', process.platform === 'win32' ? 'atlas.exe' : 'atlas');
const env = fixtureEnvironment();
const provenance = sourceContext(root, env);
const sha = (value) => createHash('sha256').update(value).digest('hex');
const binarySha = sha(fs.readFileSync(atlas));
const fixture = fixtures.find((f) => f.id === 'rename-field');
const temp = fs.realpathSync(os.tmpdir());
const dir = fs.mkdtempSync(path.join(temp, 'atlas-snapshot-'));
function invoke(exe, args, expected = 0) {
  const start = performance.now();
  const result = spawnSync(exe, args, {
    cwd: dir,
    env,
    encoding: 'utf8',
    windowsHide: true,
    timeout: 180000,
    maxBuffer: 8 * 1024 * 1024,
  });
  const elapsed_ms = performance.now() - start;
  assert.equal(result.status, expected, result.error?.message ?? result.stderr);
  return { stdout: result.stdout.trim(), elapsed_ms };
}
const git = (...args) => invoke('git', args).stdout;
function commit(files, message) {
  for (const [name, body] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), body);
  git('add', '.');
  git('commit', '-m', message);
  return git('rev-parse', 'HEAD');
}
try {
  git('init', '--object-format=sha1', '-b', 'main');
  git('config', 'core.autocrlf', 'false');
  const filler = Object.fromEntries(
    Array.from({ length: 126 }, (_, i) => ['unchanged-' + i + '.txt', 'fixture ' + i + '\n']),
  );
  const base = commit({ ...fixture.base, ...filler }, 'base');
  git('checkout', '-b', 'left');
  const left = commit(fixture.left, 'left');
  git('checkout', '-b', 'right', 'main');
  const right = commit(fixture.right, 'right');
  const tree = git('merge-tree', '--write-tree', 'left', 'right');
  const paths = git('ls-tree', '--name-only', '-r', tree).split('\n').length;
  assert.equal(paths, 128);
  const args = ['preflight', 'left', 'right', '--json'];
  const samples = [];
  let digest, version;
  for (let i = 0; i < 3; i++) {
    const { stdout, elapsed_ms } = invoke(atlas, args, 1);
    const { repository, ...report } = JSON.parse(stdout);
    assert.equal(fs.realpathSync(repository.root), fs.realpathSync(dir));
    assert.equal(report.base_sha, base);
    assert.deepEqual(report.input_shas, [left, right]);
    assert.equal(report.candidate_tree_oid, tree);
    assert.equal(report.classification, 'CONTRACT_BREAK');
    assert.equal(report.gate, 'FAIL');
    assert.ok(report.evidence.introduced.some((d) => d.code === 2339));
    version = report.evidence.analyzer_version;
    const hash = sha(JSON.stringify(report));
    digest ??= hash;
    assert.equal(hash, digest);
    assert.equal(git('status', '--porcelain'), '');
    assert.equal(git('rev-parse', 'HEAD'), right);
    assert.equal(fs.existsSync(path.join(dir, '.git', 'atlas')), false);
    samples.push(elapsed_ms);
  }
  assert.equal(sha(fs.readFileSync(atlas)), binarySha);
  assert.deepEqual(sourceContext(root, env), provenance);
  console.log(
    JSON.stringify(
      {
        schema_version: '1',
        executed_at: new Date().toISOString(),
        ...provenance,
        binary_sha256: binarySha,
        environment: {
          platform: os.platform(),
          arch: os.arch(),
          cpu: os.cpus()[0]?.model,
          cpu_count: os.cpus().length,
          memory_bytes: os.totalmem(),
          node: process.version,
          git: git('--version'),
          analyzer: version,
        },
        fixture: fixture.id,
        paths,
        base_sha: base,
        input_shas: [left, right],
        candidate_tree_oid: tree,
        command: ['atlas', ...args],
        classification: 'CONTRACT_BREAK',
        gate: 'FAIL',
        diagnostic: 2339,
        report_without_repository_sha256: digest,
        elapsed_ms: samples,
        median_ms: [...samples].sort((a, b) => a - b)[1],
        scope:
          'Three serial offline CLI processes including TypeScript startup, two TS paths and 126 unchanged text paths. Uncontrolled local timing. No verification execution or agent productivity measurement.',
      },
      null,
      2,
    ),
  );
} finally {
  assert.equal(path.dirname(fs.realpathSync(dir)), temp);
  assert.ok(
    path.basename(dir).startsWith('atlas-snapshot-') && !fs.lstatSync(dir).isSymbolicLink(),
  );
  fs.rmSync(dir, { recursive: true, force: true });
}

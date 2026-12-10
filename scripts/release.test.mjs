import { test } from 'node:test';
import assert from 'node:assert/strict';
import { betaVersion, betaTag, releasePublished, releaseAsset, targets } from '../web/release.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { verifyReleaseSource } from './release-verify.mjs';
import { releaseSBOM } from './release-sbom.mjs';
test('candidate downloads are unavailable unless publication is explicitly enabled', () => {
  for (const value of ['', '0']) assert.equal(releasePublished(value), false);
  assert.equal(releasePublished('1'), true);
  for (const value of ['true', 'yes', 'PRIVATE_VALUE'])
    assert.throws(() => releasePublished(value), /must be 0 or 1/);
});
test('release refuses stale tags, moving master, dirty source and undeclared versions', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas release Ω-'));
  const git = (...args) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true }).trim();
  try {
    git('init', '-b', 'master');
    git('config', 'user.name', 'ATLAS fixture');
    git('config', 'user.email', 'fixture@example.invalid');
    git('config', 'core.autocrlf', 'false');
    fs.writeFileSync(path.join(root, 'source.txt'), 'first\n');
    git('add', '.');
    git('commit', '-m', 'fixture');
    git('tag', betaTag);
    git('update-ref', 'refs/remotes/origin/master', 'HEAD');
    assert.equal(verifyReleaseSource(root, betaTag).commit, git('rev-parse', 'HEAD'));
    const cli = JSON.parse(
      execFileSync(
        process.execPath,
        [path.join(import.meta.dirname, 'release-verify.mjs'), betaTag],
        { cwd: root, encoding: 'utf8', windowsHide: true },
      ),
    );
    assert.equal(cli.commit, git('rev-parse', 'HEAD'));
    assert.throws(() => verifyReleaseSource(root, 'v999.0.0'), /declared beta/);
    fs.writeFileSync(path.join(root, 'source.txt'), 'second\n');
    assert.throws(() => verifyReleaseSource(root, betaTag), /clean/);
    git('add', '.');
    git('commit', '-m', 'new input');
    assert.throws(() => verifyReleaseSource(root, betaTag), /same commit/);
    git('tag', '-f', betaTag);
    assert.throws(() => verifyReleaseSource(root, betaTag), /same commit/);
    git('update-ref', 'refs/remotes/origin/master', 'HEAD');
    assert.equal(verifyReleaseSource(root, betaTag).commit, git('rev-parse', 'HEAD'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
test('SBOM retains real inventory provenance and refuses absent notices or duplicate components', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-sbom-'));
  const directory = path.join(root, 'docs/licenses');
  fs.mkdirSync(directory, { recursive: true });
  const inventory = [
    { name: 'fixture-library', version: '1.0.0', license: 'MIT', notices: ['LICENSE'] },
  ];
  const write = (data) =>
    fs.writeFileSync(path.join(directory, 'inventory.json'), JSON.stringify(data));
  try {
    write(inventory);
    assert.throws(() => releaseSBOM(root));
    fs.writeFileSync(path.join(directory, 'LICENSE'), 'fixture notice');
    const first = releaseSBOM(root);
    assert.equal(first.components.length, 1);
    assert.equal(first.components[0].version, '1.0.0');
    assert.match(first.metadata.properties[0].value, /not an OS\/container inventory/);
    inventory[0].version = '1.0.1';
    write(inventory);
    assert.notEqual(
      releaseSBOM(root).metadata.properties[1].value,
      first.metadata.properties[1].value,
    );
    write([inventory[0], inventory[0]]);
    assert.throws(() => releaseSBOM(root), /Duplicate/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
test('beta assets are pinned to one prerelease rather than the latest stable redirect', () => {
  assert.match(betaVersion, /^0\.1\.0-beta\.\d+$/);
  assert.equal(betaTag, `v${betaVersion}`);
  assert.equal(new Set(targets.map(([target]) => target)).size, 5);
  for (const [target, , ext] of targets)
    assert.equal(
      releaseAsset(`atlas-${betaVersion}-${target}.${ext}`),
      `https://github.com/DevChiniwala/atlas/releases/download/${betaTag}/atlas-${betaVersion}-${target}.${ext}`,
    );
  for (const name of ['../secret', 'latest', 'atlas-unpublished.zip', 'https://attacker.invalid'])
    assert.throws(() => releaseAsset(name));
});

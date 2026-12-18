import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { supplementLibvips } from './license-notices.mjs';
function setup() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-notices-')),
    pkg = path.join(root, 'package'),
    dest = path.join(root, 'notices');
  fs.mkdirSync(pkg);
  fs.mkdirSync(dest);
  fs.writeFileSync(path.join(pkg, 'README.md'), 'Unchanged published README');
  for (const name of [
    'sharp-libvips-1.3.4-THIRD-PARTY-NOTICES.md',
    'sharp-libvips-1.3.5-THIRD-PARTY-NOTICES.md',
    'GNU-LGPL-3.0.txt',
    'GNU-GPL-3.0.txt',
  ])
    fs.copyFileSync(
      path.join(import.meta.dirname, '../docs/licenses', name),
      path.join(dest, name),
    );
  return { root, pkg, dest };
}
const record = () => ({
  name: '@img/sharp-libvips-darwin-arm64',
  version: '1.3.4',
  license: 'LGPL-3.0-or-later',
  notices: [],
});
test('pinned libvips omission retains exact upstream/GNU texts and published README', () => {
  const { root, pkg, dest } = setup();
  try {
    const r = record();
    supplementLibvips(r, pkg, dest);
    assert.equal(r.notices.length, 4);
    assert.equal(
      fs.readFileSync(path.join(dest, r.notices[3]), 'utf8'),
      'Unchanged published README',
    );
    assert.match(r.notice_source, /exclude the native library/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
test('libvips v1.3.5 uses its own notice for Linux and macOS', () => {
  const { root, pkg, dest } = setup();
  try {
    for (const name of ['@img/sharp-libvips-linux-x64', '@img/sharp-libvips-darwin-arm64']) {
      const r = { ...record(), name, version: '1.3.5' };
      supplementLibvips(r, pkg, dest);
      assert.equal(r.notices[0], 'sharp-libvips-1.3.5-THIRD-PARTY-NOTICES.md');
      assert.equal(r.notices.length, 4);
    }
    fs.unlinkSync(path.join(dest, 'sharp-libvips-1.3.5-THIRD-PARTY-NOTICES.md'));
    assert.throws(() => supplementLibvips({ ...record(), version: '1.3.5' }, pkg, dest));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
test('other package/version/license cannot use the supplement', () => {
  const { root, pkg, dest } = setup();
  try {
    for (const changed of [{ name: 'unknown' }, { version: '2.0.0' }, { license: 'MIT' }]) {
      const r = { ...record(), ...changed };
      supplementLibvips(r, pkg, dest);
      assert.deepEqual(r.notices, []);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
test('missing canonical notice fails instead of accepting incomplete evidence', () => {
  const { root, pkg, dest } = setup();
  try {
    fs.unlinkSync(path.join(dest, 'GNU-LGPL-3.0.txt'));
    assert.throws(() => supplementLibvips(record(), pkg, dest));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

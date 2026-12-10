import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { webNotices } from './web-notices.mjs';
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-web-notices-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const dir of ['docs/licenses', 'web/node_modules/next/dist/compiled/vendor'])
    fs.mkdirSync(path.join(root, dir), { recursive: true });
  fs.writeFileSync(path.join(root, 'LICENSE'), 'Original ATLAS license\r\n');
  fs.writeFileSync(path.join(root, 'THIRD_PARTY_NOTICES.md'), 'Attribution\n');
  fs.writeFileSync(
    path.join(root, 'docs/licenses/inventory.json'),
    JSON.stringify([{ name: 'library', version: '1.0.0', notices: ['library-LICENSE'] }]),
  );
  fs.writeFileSync(
    path.join(root, 'docs/licenses/library-LICENSE'),
    'Möxy copyright\r\nPermission text\n',
  );
  fs.writeFileSync(
    path.join(root, 'web/node_modules/next/package.json'),
    JSON.stringify({ version: 'fixture' }),
  );
  fs.writeFileSync(
    path.join(root, 'web/node_modules/next/dist/compiled/vendor/LICENSE'),
    'Bundled vendor copyright\n',
  );
  return root;
}
test('browser notice bundle preserves dependency and vendored copyright bytes', (t) => {
  const result = webNotices(fixture(t));
  assert.ok(result.bytes.includes(Buffer.from('Möxy copyright\r\nPermission text\n')));
  assert.ok(result.bytes.includes(Buffer.from('Bundled vendor copyright\n')));
  assert.equal(result.dependency_notices, 1);
  assert.equal(result.bundled_notices, 1);
  assert.match(result.bytes.toString(), /not every component is used in the browser/);
});
test('missing notices prevent a public bundle', (t) => {
  const root = fixture(t);
  fs.unlinkSync(path.join(root, 'docs/licenses/library-LICENSE'));
  assert.throws(() => webNotices(root));
});
test('notice traversal cannot copy unrelated files', (t) => {
  const root = fixture(t);
  fs.writeFileSync(
    path.join(root, 'docs/licenses/inventory.json'),
    JSON.stringify([{ name: 'library', version: '1', notices: ['../private'] }]),
  );
  assert.throws(() => webNotices(root), /Invalid notice path/);
});

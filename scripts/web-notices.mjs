import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const regular = (file) => {
  const stat = fs.lstatSync(file);
  if (!stat.isFile() || stat.size > 8 * 1024 * 1024)
    throw Error('Notice must be a bounded regular file');
  return fs.readFileSync(file);
};
export function webNotices(root) {
  const directory = path.join(root, 'docs/licenses');
  const inventory = JSON.parse(regular(path.join(directory, 'inventory.json')));
  if (!Array.isArray(inventory) || inventory.length === 0) throw Error('Missing notice inventory');
  const parts = [
    Buffer.from(
      'ATLAS / THIRD-PARTY NOTICES\n\nIncludes installed runtime/build/test dependencies; not every component is used in the browser. Next.js bundled-component notices are retained without inventing their individual versions.\n\n',
    ),
  ];
  const add = (label, file) =>
    parts.push(Buffer.from(`\n===== ${label} =====\n\n`), regular(file), Buffer.from('\n'));
  add('ATLAS LICENSE', path.join(root, 'LICENSE'));
  add('ATLAS ATTRIBUTION', path.join(root, 'THIRD_PARTY_NOTICES.md'));
  const names = new Set();
  for (const item of inventory) {
    if (
      typeof item.name !== 'string' ||
      typeof item.version !== 'string' ||
      !Array.isArray(item.notices) ||
      !item.notices.length
    )
      throw Error('Incomplete dependency notices');
    parts.push(Buffer.from(`\n${item.name} ${item.version}\n`));
    for (const name of item.notices) {
      if (typeof name !== 'string' || path.basename(name) !== name)
        throw Error('Invalid notice path');
      if (!names.has(name)) {
        add(name, path.join(directory, name));
        names.add(name);
      }
    }
  }
  const next = fs.realpathSync(path.join(root, 'web/node_modules/next'));
  const nextVersion = JSON.parse(regular(path.join(next, 'package.json'))).version;
  if (typeof nextVersion !== 'string' || !nextVersion)
    throw Error('Missing Next.js container version');
  const bundled = [];
  function visit(dir, depth = 0) {
    if (depth > 30) throw Error('Bundled notice directory is too deep');
    for (const entry of fs
      .readdirSync(dir, { withFileTypes: true })
      .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
      const file = path.join(dir, entry.name);
      if (entry.isSymbolicLink()) throw Error('Symlinked bundled notice tree is not supported');
      if (entry.isDirectory()) visit(file, depth + 1);
      else if (
        /(^|[._-])(licen[sc]es?|notices?|copying|thirdpartynoticetext)([._-]|$)/i.test(entry.name)
      ) {
        const relative = path.relative(next, file).split(path.sep).join('/');
        add(`Next.js ${nextVersion} bundled component / ${relative}`, file);
        bundled.push(relative);
      }
    }
  }
  visit(path.join(next, 'dist/compiled'));
  if (!bundled.length) throw Error('Missing Next.js bundled notices');
  return {
    bytes: Buffer.concat(parts),
    dependency_notices: names.size,
    bundled_notices: bundled.length,
    next_version: nextVersion,
  };
}
export function writeWebNotices(root) {
  const result = webNotices(root);
  fs.writeFileSync(path.join(root, 'web/public/third-party-notices.txt'), result.bytes);
  return {
    dependency_notices: result.dependency_notices,
    bundled_notices: result.bundled_notices,
    next_version: result.next_version,
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(writeWebNotices(path.resolve(import.meta.dirname, '..'))));

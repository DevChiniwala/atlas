import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { betaVersion } from '../web/release.mjs';
export function releaseSBOM(root) {
  const directory = path.join(root, 'docs/licenses');
  const bytes = fs.readFileSync(path.join(directory, 'inventory.json'));
  const inventory = JSON.parse(bytes);
  if (!Array.isArray(inventory) || inventory.length === 0)
    throw Error('Missing dependency notice inventory');
  const seen = new Set();
  const components = inventory.map((record, index) => {
    if (
      typeof record.name !== 'string' ||
      !record.name ||
      typeof record.version !== 'string' ||
      !record.version ||
      !Array.isArray(record.notices) ||
      !record.notices.length
    )
      throw Error('Incomplete dependency notice inventory');
    const key = `${record.name}@${record.version}`;
    if (seen.has(key)) throw Error('Duplicate inventory component');
    seen.add(key);
    for (const notice of record.notices) {
      if (
        typeof notice !== 'string' ||
        path.basename(notice) !== notice ||
        !fs.lstatSync(path.join(directory, notice)).isFile()
      )
        throw Error('Missing or invalid dependency notice');
    }
    return {
      type: 'library',
      'bom-ref': `dependency-${index}`,
      name: record.name,
      version: record.version,
      ...(typeof record.license === 'string'
        ? { licenses: [{ license: { name: record.license } }] }
        : {}),
    };
  });
  return {
    bomFormat: 'CycloneDX',
    specVersion: '1.6',
    version: 1,
    metadata: {
      component: { type: 'application', name: 'atlas', version: betaVersion },
      properties: [
        {
          name: 'atlas:inventory-scope',
          value:
            'Installed Go and JavaScript runtime, build and test dependencies on the build host; not an OS/container inventory',
        },
        {
          name: 'atlas:notice-inventory-sha256',
          value: createHash('sha256').update(bytes).digest('hex'),
        },
      ],
    },
    components,
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = path.resolve(import.meta.dirname, '..');
  const manifest = JSON.parse(
    fs.readFileSync(path.join(root, 'dist/packages/manifest.json'), 'utf8'),
  );
  if (manifest.version !== betaVersion) throw Error('Package version does not match the beta SBOM');
  fs.writeFileSync(
    path.join(root, 'dist/packages/sbom.cdx.json'),
    JSON.stringify(releaseSBOM(root), null, 2) + '\n',
  );
}

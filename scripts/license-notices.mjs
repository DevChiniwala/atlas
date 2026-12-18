import fs from 'node:fs';
import path from 'node:path';
// These pinned published libvips packages omit their license text. Preserve
// each README and the matching upstream notice table plus canonical GNU texts.
// This is deliberately not a general missing-license exemption.
export function supplementLibvips(record, dir, dest) {
  if (
    record.notices.length ||
    !record.name.startsWith('@img/sharp-libvips-') ||
    !['1.3.4', '1.3.5'].includes(record.version) ||
    record.license !== 'LGPL-3.0-or-later'
  )
    return;
  const notices = [
    `sharp-libvips-${record.version}-THIRD-PARTY-NOTICES.md`,
    'GNU-LGPL-3.0.txt',
    'GNU-GPL-3.0.txt',
  ];
  for (const file of notices)
    if (!fs.statSync(path.join(dest, file)).isFile())
      throw Error(`Missing supplemental notice: ${file}`);
  const readme = fs.readFileSync(path.join(dir, 'README.md'));
  const name = `${record.name.replaceAll('/', '_').replaceAll('@', '')}-${record.version}-README.md`;
  fs.writeFileSync(path.join(dest, name), readme);
  record.notices = [...notices, name];
  record.notice_source = `Pinned sharp-libvips v${record.version} upstream notice table, canonical GNU LGPLv3/GPLv3, and unchanged published package README. ATLAS runtime archives exclude the native library. Redistribution remains subject to upstream licensing.`;
}

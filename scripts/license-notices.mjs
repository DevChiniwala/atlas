import fs from "node:fs";
import path from "node:path";
// The pinned published libvips package omits its license text. Preserve its
// own README and upstream's versioned notice table plus canonical GNU texts.
// This is deliberately not a general missing-license exemption.
export function supplementLibvips(record, dir, dest) {
  if (
    record.notices.length ||
    !record.name.startsWith("@img/sharp-libvips-") ||
    record.version !== "1.3.4" ||
    record.license !== "LGPL-3.0-or-later"
  )
    return;
  const notices = [
    "sharp-libvips-1.3.4-THIRD-PARTY-NOTICES.md",
    "GNU-LGPL-3.0.txt",
    "GNU-GPL-3.0.txt",
  ];
  for (const file of notices)
    if (!fs.statSync(path.join(dest, file)).isFile())
      throw Error(`Missing supplemental notice: ${file}`);
  const readme = fs.readFileSync(path.join(dir, "README.md"));
  const name = `${record.name.replaceAll("/", "_").replaceAll("@", "")}-${record.version}-README.md`;
  fs.writeFileSync(path.join(dest, name), readme);
  record.notices = [...notices, name];
  record.notice_source =
    "Pinned sharp-libvips v1.3.4 upstream notice table, canonical GNU LGPLv3/GPLv3, and unchanged published package README. Native build dependency, not bundled in ATLAS archives; no exception to upstream obligations is granted.";
}

import { createHash } from "node:crypto";
import { ROOT } from "./project.mjs";

const digest = (value) => createHash("sha256").update(value).digest("hex");
const relevant = (p) => /\.(?:tsx?|mts|cts|json)$/.test(p);
const versionPattern = /^\d+\.\d+\.\d+(?:-[0-9a-z.-]+)?(?:\+[0-9a-z.-]+)?$/i;
const namePattern = /^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/i;

function packageRoot(file) {
  const parts = file.split("/"),
    index = parts.lastIndexOf("node_modules");
  if (index < 0 || !parts[index + 1]) return undefined;
  const end = index + (parts[index + 1].startsWith("@") ? 3 : 2);
  if (parts.length < end) return undefined;
  return parts.slice(0, end).join("/");
}

// This is Git snapshot provenance, not registry authentication or a dependency
// installer. No host node_modules, lockfile fetches or network calls are used.
export function dependencyContext(fs, limitations) {
  // A manifest-only probe (for example an intentionally empty @types stub) is
  // not proof that a package supplies the program's types/configuration.
  const roots = [
    ...new Set(
      [...fs.reads]
        .filter((p) => !p.endsWith("/package.json"))
        .map(packageRoot)
        .filter(Boolean),
    ),
  ].sort();
  const packages = [];
  let bytes = 0,
    count = 0;
  if (roots.length > 32)
    limitations.push("Dependency context exceeds 32 packages");
  for (const root of roots.slice(0, 32)) {
    const manifestPath = root + "/package.json",
      raw = fs.virtual.get(manifestPath);
    let manifest;
    try {
      if (raw === undefined || Buffer.byteLength(raw, "utf8") > 65536)
        throw Error();
      manifest = JSON.parse(raw);
      if (
        typeof manifest.name !== "string" ||
        manifest.name.length > 214 ||
        !namePattern.test(manifest.name) ||
        typeof manifest.version !== "string" ||
        manifest.version.length > 64 ||
        !versionPattern.test(manifest.version)
      )
        throw Error();
    } catch {
      limitations.push(
        `Snapshot package lacks valid name/version metadata: ${root.slice(ROOT.length + 1)}`,
      );
      continue;
    }
    const entries = [...fs.virtual]
      .filter(([p]) => packageRoot(p) === root && relevant(p))
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    const files = [];
    for (const [file, text] of entries) {
      bytes += Buffer.byteLength(text, "utf8");
      count++;
      if (bytes > 8 * 1024 * 1024 || count > 4096) {
        limitations.push("Dependency context exceeds 4096 files or 8 MiB");
        break;
      }
      files.push({ path: file.slice(ROOT.length + 1), sha256: digest(text) });
    }
    const used = files.filter((f) => fs.reads.has(ROOT + "/" + f.path));
    if (!used.some((f) => !f.path.endsWith("/package.json")))
      limitations.push(
        `Snapshot package provides no selected declaration/configuration: ${manifest.name}`,
      );
    const relativeRoot = root.slice(ROOT.length + 1);
    packages.push({
      root: relativeRoot,
      name: manifest.name,
      version: manifest.version,
      fingerprint_scope: "typescript-and-json",
      manifest_sha256: digest(raw),
      content_fingerprint: digest(
        JSON.stringify(
          files.map((f) => [f.path.slice(relativeRoot.length + 1), f.sha256]),
        ),
      ),
      used_files: used,
    });
  }
  const identities = new Map();
  for (const pkg of packages) {
    const key = pkg.name + "@" + pkg.version,
      previous = identities.get(key);
    if (previous && previous !== pkg.content_fingerprint)
      limitations.push(`Conflicting snapshot package contents for ${key}`);
    identities.set(key, pkg.content_fingerprint);
  }
  const local_declarations = [];
  for (const file of [...fs.reads].sort())
    if (!packageRoot(file) && /\.d\.[cm]?ts$/.test(file)) {
      const text = fs.virtual.get(file);
      bytes += Buffer.byteLength(text, "utf8");
      count++;
      if (bytes > 8 * 1024 * 1024 || count > 4096) {
        limitations.push("Dependency context exceeds 4096 files or 8 MiB");
        break;
      }
      local_declarations.push({
        path: file.slice(ROOT.length + 1),
        sha256: digest(text),
      });
    }
  const value = { source: "git-snapshot", packages, local_declarations };
  return { ...value, fingerprint: digest(JSON.stringify(value)) };
}

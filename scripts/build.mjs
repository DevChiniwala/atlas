import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "dist");
fs.mkdirSync(outDir, { recursive: true });
const goCmd = process.env.ATLAS_GO || "go";

const targets = [
  { goos: "linux", goarch: "amd64", ext: "" },
  { goos: "linux", goarch: "arm64", ext: "" },
  { goos: "darwin", goarch: "amd64", ext: "" },
  { goos: "darwin", goarch: "arm64", ext: "" },
  { goos: "windows", goarch: "amd64", ext: ".exe" },
];

const version = process.env.ATLAS_VERSION || "0.1.0-dev";
if (!/^[A-Za-z0-9][A-Za-z0-9.+_-]{0,63}$/.test(version))
  throw Error("Invalid release version");
const git = (args) => {
  const r = spawnSync("git", args, {
    cwd: root,
    encoding: "utf8",
    windowsHide: true,
  });
  if (r.status !== 0) throw Error("Cannot record build source provenance");
  return r.stdout.trim();
};
const source_commit = git(["rev-parse", "HEAD"]);
const source_dirty = git(["status", "--porcelain"]).length > 0;
const ldflags = `-s -w -X main.version=${version}`;
const results = [];
let failed = false;

for (const { goos, goarch, ext } of targets) {
  const name = `atlas-${goos}-${goarch}${ext}`;
  const out = path.join(outDir, name);
  console.log(`Building ${name}...`);
  const r = spawnSync(
    goCmd,
    ["build", "-trimpath", "-ldflags", ldflags, "-o", out, "./cmd/atlas/"],
    {
      cwd: root,
      env: { ...process.env, GOOS: goos, GOARCH: goarch, CGO_ENABLED: "0" },
      encoding: "utf8",
      timeout: 120000,
      windowsHide: true,
    },
  );
  const ok = r.status === 0;
  results.push({
    target: `${goos}/${goarch}`,
    file: name,
    ok,
    error: r.error?.message || r.stderr?.trim() || null,
  });
  if (!ok) {
    failed = true;
    console.error(`  FAILED: ${r.stderr || r.error?.message}`);
  } else {
    const stat = fs.statSync(out);
    console.log(`  OK (${(stat.size / 1024 / 1024).toFixed(1)} MB)`);
  }
}

import { createHash } from "node:crypto";
for (const r of results) {
  if (!r.ok) continue;
  const hash = createHash("sha256");
  hash.update(fs.readFileSync(path.join(outDir, r.file)));
  r.sha256 = hash.digest("hex");
}

const manifest = {
  source_commit,
  source_dirty,
  built_at: new Date().toISOString(),
  version,
  targets: results,
};
fs.writeFileSync(
  path.join(outDir, "manifest.json"),
  JSON.stringify(manifest, null, 2),
);
console.log(
  failed
    ? "\nSome builds failed."
    : `\nAll ${targets.length} builds succeeded.`,
);
process.exitCode = failed ? 1 : 0;

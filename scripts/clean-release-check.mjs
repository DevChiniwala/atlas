import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
const root = path.resolve(import.meta.dirname, ".."),
  results = [];
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1" };
function run(command, args, cwd, timeout = 300000) {
  console.log(`Running ${command} ${args.join(" ")}`);
  const r = spawnSync(command, args, {
    cwd,
    env,
    encoding: "utf8",
    windowsHide: true,
    timeout,
    maxBuffer: 16 * 1024 * 1024,
  });
  results.push({
    command,
    args,
    cwd,
    exit_code: r.status,
    stdout: r.stdout,
    stderr: r.stderr,
    error: r.error?.message,
  });
  assert.equal(r.status, 0, `${command}: ${r.error?.message || r.stderr}`);
  return r.stdout.trim();
}
function pnpm(args, cwd) {
  return process.platform === "win32"
    ? run("cmd.exe", ["/d", "/s", "/c", "pnpm " + args.join(" ")], cwd)
    : run("pnpm", args, cwd);
}
const commit = run("git", ["rev-parse", "HEAD"], root),
  branch = run("git", ["branch", "--show-current"], root);
assert.ok(branch, "audit needs a named branch");
const location = fs.mkdtempSync(path.join(os.tmpdir(), "atlas-clean-release-")),
  checkout = path.join(location, "source");
let passed = false;
try {
  run(
    "git",
    [
      "clone",
      "--no-hardlinks",
      "--single-branch",
      "--branch",
      branch,
      root,
      checkout,
    ],
    root,
  );
  assert.equal(run("git", ["rev-parse", "HEAD"], checkout), commit);
  const install = ["install", "--frozen-lockfile", "--ignore-scripts"];
  if (process.env.ATLAS_AUDIT_OFFLINE === "1") install.push("--offline");
  pnpm(install, checkout);
  const go = process.env.ATLAS_GO || "go";
  run(go, ["test", "./..."], checkout);
  run(go, ["vet", "./..."], checkout);
  run(
    go,
    [
      "build",
      "-o",
      process.platform === "win32" ? "bin/atlas.exe" : "bin/atlas",
      "./cmd/atlas",
    ],
    checkout,
  );
  run(
    path.join(
      checkout,
      "bin",
      process.platform === "win32" ? "atlas.exe" : "atlas",
    ),
    ["doctor"],
    checkout,
  );
  pnpm(["test"], checkout);
  pnpm(["--filter", "@atlas/web", "build"], checkout);
  run(process.execPath, ["scripts/build.mjs"], checkout);
  const built = JSON.parse(
    fs.readFileSync(path.join(checkout, "dist/manifest.json"), "utf8"),
  );
  assert.equal(built.source_commit, commit);
  assert.equal(
    built.source_dirty,
    false,
    "clean source unexpectedly modified before build",
  );
  run(process.execPath, ["scripts/licenses.mjs"], checkout);
  run(process.execPath, ["scripts/package.mjs"], checkout);
  env.ATLAS_PACKAGE_OFFLINE =
    process.env.ATLAS_AUDIT_OFFLINE === "1" ? "1" : "0";
  // Each child retains its own execution deadline. The image-enabled sequence
  // includes five independent full demo variants, not one verification run.
  run(process.execPath, ["scripts/package-smoke.mjs"], checkout,
    env.ATLAS_PACKAGE_TEST_IMAGE ? 1200000 : 600000);
  passed = true;
} finally {
  const report = {
    tested_at: new Date().toISOString(),
    source_commit: commit,
    branch,
    checkout,
    platform: process.platform,
    node: process.version,
    passed,
    results,
  };
  fs.writeFileSync(
    path.join(root, "docs/evidence/clean-release-check.json"),
    JSON.stringify(report, null, 2),
  );
  console.log(
    `${passed ? "PASS" : "FAIL"}: clean checkout preserved at ${checkout}`,
  );
}

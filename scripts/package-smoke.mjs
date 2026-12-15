import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
const root = path.resolve(import.meta.dirname, "..");
const manifest = JSON.parse(
  fs.readFileSync(path.join(root, "dist/packages/manifest.json"), "utf8"),
);
const platform = { win32: "windows", darwin: "darwin", linux: "linux" }[
  process.platform
];
const arch = { x64: "amd64", arm64: "arm64" }[process.arch];
const pkg = manifest.packages.find((p) => p.target === `${platform}/${arch}`);
assert.ok(pkg, "native target package missing");
const archive = path.join(root, "dist/packages", pkg.archive);
assert.equal(
  createHash("sha256").update(fs.readFileSync(archive)).digest("hex"),
  pkg.sha256,
);
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "atlas-extracted-package-"));
const commands = [];
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1" };
delete env.ATLAS_ANALYZER;
delete env.ATLAS_TEST_IMAGE;
delete env.ATLAS_BOARD_TEST_IMAGE;
delete env.ATLAS_BENCH_TEST_IMAGE;
delete env.ATLAS_EVIDENCE_FILE;
const image = process.env.ATLAS_PACKAGE_TEST_IMAGE;
if (image) {
  assert.match(image, /^sha256:[a-f0-9]{64}$/);
  env.ATLAS_TEST_IMAGE = image;
  env.ATLAS_BOARD_TEST_IMAGE = image;
}
function run(command, args, cwd, timeout = 180000) {
  const started = Date.now();
  console.log(`Package check ${commands.length + 1}: ${path.basename(command)} ${args[0] || ""}`);
  const result = spawnSync(command, args, {
    cwd,
    env,
    encoding: "utf8",
    windowsHide: true,
    timeout,
    maxBuffer: 8 * 1024 * 1024,
  });
  commands.push({
    command,
    args,
    started_at: new Date(started).toISOString(),
    duration_ms: Date.now() - started,
    exit_code: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
    error: result.error?.message,
  });
  assert.equal(
    result.status,
    0,
    `${command} failed: ${result.stderr || result.error?.message}`,
  );
  console.log(`Package check ${commands.length}: exit ${result.status} (${Date.now() - started} ms)`);
  return result.stdout;
}
try {
  // Standalone tagged checks also need a ZIP-capable reader under Git Bash.
  const tar =
    process.platform === "win32"
      ? path.join(process.env.SystemRoot, "System32", "tar.exe")
      : "tar";
  run(tar, ["-xf", archive, "-C", temp], root);
  assert.ok(fs.existsSync(path.join(temp, "docs/licenses/inventory.json")));
  assert.ok(fs.existsSync(path.join(temp, "web/out/dashboard/index.html")));
  assert.ok(fs.existsSync(path.join(temp, "web/out/third-party-notices.txt")));
  const install = [
    "install",
    "--prod",
    "--frozen-lockfile",
    "--ignore-scripts",
  ];
  if (process.env.ATLAS_PACKAGE_OFFLINE === "1") install.push("--offline");
  if (process.platform === "win32")
    run("cmd.exe", ["/d", "/s", "/c", "pnpm " + install.join(" ")], temp);
  else run("pnpm", install, temp);
  const executable = path.join(
    temp,
    "bin",
    process.platform === "win32" ? "atlas.exe" : "atlas",
  );
  for (const argument of ["version", "--version"]) {
    assert.equal(run(executable, [argument], temp).trim(), `atlas ${manifest.version}`);
  }
  const doctor = JSON.parse(run(executable, ["doctor"], temp));
  const mcp = JSON.parse(run(process.execPath, ["scripts/mcp-smoke.mjs"], temp));
  assert.equal(mcp.checks, 7); assert.equal(mcp.completed, true);
  const context = JSON.parse(run(process.execPath,["scripts/context-smoke.mjs"],temp));
  assert.equal(context.checks,9);
  assert.equal(context.classification,"CONTRACT_BREAK");
  assert.equal(context.verdict,"NOT_VERIFIED");
  const board=JSON.parse(run(process.execPath,["scripts/board-smoke.mjs"],temp));
  assert.equal(board.checks,16);assert.equal(board.acknowledged,"ACKNOWLEDGED");assert.equal(board.ambiguous,"OUTCOME_UNKNOWN");assert.equal(board.gate,"NOT_VERIFIED");
  const demo = JSON.parse(run(process.execPath, ["scripts/demo.mjs"], temp));
  const benchmark=JSON.parse(run(process.execPath,["benchmarks/run.mjs","--cases","rename-field,independent-features,textual-conflict,individual-branch-error,unsupported-configuration"],temp,240000));
  assert.equal(benchmark.summary.fixtures,5);assert.equal(benchmark.summary.static_unknown,2);assert.deepEqual(benchmark.summary.verification_statuses,{PASS:0,FAIL:1,NOT_VERIFIED:4});
  const configuredDemo = JSON.parse(
    run(process.execPath, ["scripts/demo.mjs", "--project-config"], temp),
  );
  assert.deepEqual(
    configuredDemo.evidence.map((e) => e.classification),
    ["CONTRACT_BREAK", "NO_DETECTED_CONFLICT"],
  );
  assert.deepEqual(
    configuredDemo.evidence.map((e) => e.receipt.verdict),
    image ? ["FAIL", "PASS"] : ["NOT_VERIFIED", "NOT_VERIFIED"],
  );
  assert.equal(configuredDemo.scope_drop.classification, "UNKNOWN");
  assert.equal(configuredDemo.scope_drop.receipt.verdict, "NOT_VERIFIED");
  const referencedDemo = JSON.parse(
    run(process.execPath, ["scripts/demo.mjs", "--project-references"], temp),
  );
  assert.deepEqual(
    referencedDemo.evidence.map((e) => e.classification),
    ["CONTRACT_BREAK", "NO_DETECTED_CONFLICT"],
  );
  assert.deepEqual(
    referencedDemo.evidence.map((e) => e.receipt.verdict),
    image ? ["FAIL", "PASS"] : ["NOT_VERIFIED", "NOT_VERIFIED"],
  );
  assert.equal(referencedDemo.scope_drop.receipt.verdict, "NOT_VERIFIED");
  const packageDemo = JSON.parse(
    run(process.execPath, ["scripts/demo.mjs", "--snapshot-packages"], temp),
  );
  assert.deepEqual(
    packageDemo.evidence.map((e) => e.classification),
    ["CONTRACT_BREAK", "NO_DETECTED_CONFLICT"],
  );
  assert.deepEqual(
    packageDemo.evidence.map((e) => e.receipt.verdict),
    image ? ["FAIL", "PASS"] : ["NOT_VERIFIED", "NOT_VERIFIED"],
  );
  assert.equal(packageDemo.scope_drop.receipt.verdict, "NOT_VERIFIED");
  const importedDemo = JSON.parse(
    run(process.execPath, ["scripts/demo.mjs", "--imported-packages"], temp),
  );
  assert.deepEqual(importedDemo.evidence.map((e) => e.classification), ["CONTRACT_BREAK", "NO_DETECTED_CONFLICT"]);
  assert.deepEqual(importedDemo.evidence.map((e) => e.receipt.verdict), image ? ["FAIL", "PASS"] : ["NOT_VERIFIED", "NOT_VERIFIED"]);
  assert.ok(importedDemo.evidence.every((e) => e.import_report.applied && e.import_report.commit_required));
  assert.equal(importedDemo.scope_drop.receipt.verdict, "NOT_VERIFIED");
  assert.ok(
    packageDemo.evidence.every((e) =>
      e.projected_edge.analyzer_version.startsWith("atlas-ts/5"),
    ),
  );
  assert.deepEqual(
    demo.evidence.map((e) => e.classification),
    ["CONTRACT_BREAK", "NO_DETECTED_CONFLICT"],
  );
  if (image)
    assert.deepEqual(
      demo.evidence.map((e) => e.receipt.verdict),
      ["FAIL", "PASS"],
    );
  else
    assert.ok(
      demo.evidence.every((e) => e.receipt.verdict === "NOT_VERIFIED"),
      "static package test must not pretend container execution",
    );
  const result = {
    tested_at: new Date().toISOString(),
    source_commit: manifest.source_commit,
    source_dirty: manifest.source_dirty,
    platform: process.platform,
    arch: process.arch,
    package: pkg.archive,
    sha256: pkg.sha256,
    doctor,
    checks: [
      "archive checksum",
      "native extraction",
      "dashboard and notices retained",
      "production dependency installation",
      "native doctor",
      "packaged stdio MCP status/preflight, missing-policy refusal and process-error recovery",
      "explicit task-context workflow against offline MCP mock; history cannot approve landing",
      "explicit board consent against offline MCP mock; one dispatch and no ambiguous retry",
      "read-only board reconciliation against offline MCP mock; evidence never releases delivery fence",
      "packaged local-config inheritance, alias and file-selection fixture",
      "packaged project-reference build and original-source consumer evidence",
      "packaged Git-snapshot config/type packages with versioned fingerprints",
      "preview-pinned dependency import, retained licenses and Git-only execution after source removal",
      "narrowed configuration cannot authorize unverified integration",
      image
        ? "Docker candidate FAIL/PASS with individual PASS and stale landing rejection"
        : "offline static demo conflict/control with NOT_VERIFIED",
    ],
    commands,
  };
  fs.writeFileSync(
    path.join(root, `docs/evidence/package-smoke-${platform}-${arch}.json`),
    JSON.stringify(result, null, 2),
  );
  console.log(`Native package smoke passed: ${pkg.target}`);
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}

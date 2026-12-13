import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { packageRelease } from "./package.mjs";
const repo = path.resolve(import.meta.dirname, ".."),
  temp = fs.mkdtempSync(path.join(os.tmpdir(), "atlas-package-test-"));
const helper = path.join(
  temp,
  process.platform === "win32" ? "archive.exe" : "archive",
);
before(() => {
  const r = spawnSync(
    process.env.ATLAS_GO || "go",
    ["build", "-o", helper, "./scripts/archive"],
    { cwd: repo, encoding: "utf8", windowsHide: true, timeout: 180000 },
  );
  assert.equal(r.status, 0, r.stderr);
});
after(() => fs.rmSync(temp, { recursive: true, force: true }));
function fixture() {
  const root = fs.mkdtempSync(path.join(temp, "input-"));
  const put = (name, text) => {
    const full = path.join(root, name);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, text);
  };
  for (const name of [
    "package.json",
    "pnpm-lock.yaml",
    "pnpm-workspace.yaml",
    "THIRD_PARTY_NOTICES.md",
    "LICENSE",
    "docs/PROTOCOL.md",
    "docs/AGENT_ADAPTERS.md",
    "docs/OPENCRAWL.md",
    "docs/BOARD_NOTIFICATIONS.md",
    "docs/TYPESCRIPT_ANALYZER.md",
    "docs/DEPENDENCY_IMPORT.md",
    "docs/SECURITY.md",
    "docs/BENCHMARKS.md",
    "benchmarks/run.mjs",
    "benchmarks/fixtures.mjs",
    "benchmarks/metrics.mjs",
    "scripts/demo.mjs",
    "scripts/demo-summary.mjs",
    "scripts/mcp-smoke.mjs",
    "scripts/context-smoke.mjs",
    "scripts/board-smoke.mjs",
    "scripts/verifier.Dockerfile",
    ".dockerignore",
    "go.mod",
    "go.sum",
    "cmd/atlas-runner/main_linux.go",
    "internal/sandbox/protocol.go",
    "analyzers/typescript/worker.mjs",
    "analyzers/typescript/project.mjs",
    "analyzers/typescript/solution.mjs",
    "analyzers/typescript/context.mjs",
    "adapters/mcp/server.mjs",
    "adapters/mcp/command.mjs",
    "adapters/opencrawl/client.mjs",
    "adapters/opencrawl/context.mjs",
    "adapters/opencrawl/mcp-session.mjs",
    "adapters/opencrawl/board-publish.mjs",
    "adapters/opencrawl/board-reconcile.mjs",
    "pkg/protocol/contracts.schema.json",
    "docs/licenses/inventory.json",
    "docs/licenses/dependency-LICENSE",
    "web/out/index.html",
    "web/out/third-party-notices.txt",
  ])
    put(name, "fixture payload");
  put(
    "docs/licenses/inventory.json",
    JSON.stringify([
      { name: "fixture-dependency", notices: ["dependency-LICENSE"] },
    ]),
  );
  const targets = [
    "linux/amd64",
    "linux/arm64",
    "darwin/amd64",
    "darwin/arm64",
    "windows/amd64",
  ].map((target) => {
    const file =
      "atlas-" +
      target.replace("/", "-") +
      (target.startsWith("windows/") ? ".exe" : "");
    put("dist/" + file, "fixture binary " + target);
    return {
      target,
      file,
      ok: true,
      sha256: createHash("sha256")
        .update(fs.readFileSync(path.join(root, "dist", file)))
        .digest("hex"),
    };
  });
  const git = (args) => {
    const r = spawnSync("git", args, {
      cwd: root,
      encoding: "utf8",
      windowsHide: true,
      env: {
        ...process.env,
        GIT_CONFIG_GLOBAL: process.platform === "win32" ? "NUL" : "/dev/null",
        GIT_CONFIG_NOSYSTEM: "1",
      },
    });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  git(["init", "-b", "main"]);
  git([
    "-c",
    "user.name=Fixture",
    "-c",
    "user.email=fixture@atlas.invalid",
    "-c",
    "commit.gpgsign=false",
    "commit",
    "--allow-empty",
    "-m",
    "fixture",
  ]);
  const manifest = {
    version: "0.1.0-test",
    source_commit: git(["rev-parse", "HEAD"]),
    source_dirty: true,
    targets,
  };
  put("dist/manifest.json", JSON.stringify(manifest));
  return { root, manifest, put };
}
test("five target-correct archives retain notices and matching checksums", () => {
  const { root } = fixture();
  const result = packageRelease(root, { archiveHelper: helper });
  assert.equal(result.packages.length, 5);
  for (const pkg of result.packages) {
    const raw = fs.readFileSync(path.join(root, "dist/packages", pkg.archive));
    assert.equal(createHash("sha256").update(raw).digest("hex"), pkg.sha256);
    assert.ok(pkg.files.includes("docs/licenses/dependency-LICENSE"));
    assert.ok(pkg.files.includes("web/out/index.html"));
    assert.ok(pkg.files.includes("README.md"));
    assert.equal(
      pkg.files.filter((f) => f === "analyzers/typescript/project.mjs").length,
      1,
    );
    assert.equal(
      pkg.files.filter((f) => f === "analyzers/typescript/solution.mjs").length,
      1,
    );
    assert.equal(
      new Set(pkg.files).size,
      pkg.files.length,
      "payload paths must be unique",
    );
    assert.deepEqual(
      [...raw.subarray(0, 2)],
      pkg.target.startsWith("windows/") ? [0x50, 0x4b] : [0x1f, 0x8b],
    );
  }
});
test("packaging fails closed for missing binary, checksum tampering, partial manifest and missing notices", () => {
  for (const condition of [
    "missing",
    "tampered",
    "partial",
    "notices",
    "browser-notices",
    "empty-inventory",
    "stale-source",
    "native-payload",
    "missing-project-loader",
    "missing-solution-loader",
    "missing-dependency-context",
    "missing-mcp-session",
    "missing-mcp-command",
    "missing-mcp-server",
    "missing-board-adapter",
    "missing-board-reconciliation",
    "missing-benchmark-metrics",
  ]) {
    const { root, manifest, put } = fixture();
    if (condition === "browser-notices")
      fs.unlinkSync(path.join(root, "web/out/third-party-notices.txt"));
    if (condition === "missing-project-loader")
      fs.unlinkSync(path.join(root, "analyzers/typescript/project.mjs"));
    if (condition === "missing-mcp-session")fs.unlinkSync(path.join(root,"adapters/opencrawl/mcp-session.mjs"));
    if (condition === "missing-mcp-command")fs.unlinkSync(path.join(root,"adapters/mcp/command.mjs"));
    if (condition === "missing-mcp-server")fs.unlinkSync(path.join(root,"adapters/mcp/server.mjs"));
    if (condition === "missing-board-adapter")fs.unlinkSync(path.join(root,"adapters/opencrawl/board-publish.mjs"));
    if (condition === "missing-board-reconciliation")fs.unlinkSync(path.join(root,"adapters/opencrawl/board-reconcile.mjs"));
    if (condition === "missing-benchmark-metrics")fs.unlinkSync(path.join(root,"benchmarks/metrics.mjs"));
    if (condition === "missing-dependency-context")
      fs.unlinkSync(path.join(root, "analyzers/typescript/context.mjs"));
    if (condition === "missing-solution-loader")
      fs.unlinkSync(path.join(root, "analyzers/typescript/solution.mjs"));
    if (condition === "stale-source") {
      manifest.source_commit = "0".repeat(40);
      put("dist/manifest.json", JSON.stringify(manifest));
    }
    if (condition === "native-payload")
      put("web/out/lib-build-only.so.1", "must not distribute");
    if (condition === "missing")
      fs.unlinkSync(path.join(root, "dist", manifest.targets[0].file));
    if (condition === "tampered")
      put("dist/" + manifest.targets[0].file, "tampered");
    if (condition === "partial") {
      manifest.targets.pop();
      put("dist/manifest.json", JSON.stringify(manifest));
    }
    if (condition === "empty-inventory")
      put("docs/licenses/inventory.json", "[]");
    if (condition === "notices")
      fs.rmSync(path.join(root, "docs/licenses"), { recursive: true });
    put("dist/packages/manifest.json", "old success");
    assert.throws(
      () => packageRelease(root, { archiveHelper: helper }),
      undefined,
      condition,
    );
    assert.equal(
      fs.existsSync(path.join(root, "dist/packages/manifest.json")),
      false,
    );
  }
});
test("unsafe version cannot escape package directory", () => {
  const { root, manifest, put } = fixture();
  manifest.version = "../escape";
  put("dist/manifest.json", JSON.stringify(manifest));
  assert.throws(
    () => packageRelease(root, { archiveHelper: helper }),
    /version/,
  );
});

test("concurrent packager cannot overwrite active output metadata", () => {
  const { root, put } = fixture();
  put("dist/packages/.packaging.lock", "active");
  put("dist/packages/manifest.json", "previous");
  assert.throws(
    () => packageRelease(root, { archiveHelper: helper }),
    /EEXIST/,
  );
  assert.equal(
    fs.readFileSync(path.join(root, "dist/packages/manifest.json"), "utf8"),
    "previous",
  );
});

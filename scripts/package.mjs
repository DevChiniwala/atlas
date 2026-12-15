import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const sourceRoot = path.resolve(import.meta.dirname, "..");
const targets = new Map([
  ["linux/amd64", "atlas-linux-amd64"],
  ["linux/arm64", "atlas-linux-arm64"],
  ["darwin/amd64", "atlas-darwin-amd64"],
  ["darwin/arm64", "atlas-darwin-arm64"],
  ["windows/amd64", "atlas-windows-amd64.exe"],
]);
const digest = (file) =>
  createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const requiredFiles = [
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
];
function regular(file) {
  if (!fs.lstatSync(file).isFile() || fs.lstatSync(file).isSymbolicLink())
    throw Error(`Expected regular file: ${file}`);
}
function collect(dir, base) {
  const result = [];
  if (fs.lstatSync(dir).isSymbolicLink())
    throw Error(`Symlinked package directory: ${dir}`);
  for (const e of fs
    .readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))) {
    if (
      e.name === "node_modules" ||
      e.name === ".git" ||
      e.name.endsWith(".test.mjs")
    )
      continue;
    const full = path.join(dir, e.name),
      rel = path.posix.join(base, e.name);
    if (e.isSymbolicLink()) throw Error(`Symlinked package payload: ${full}`);
    if (e.isDirectory()) result.push(...collect(full, rel));
    else {
      regular(full);
      result.push({ abs: full, rel });
    }
  }
  return result;
}
function run(command, args, cwd) {
  const r = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    windowsHide: true,
    timeout: 180000,
  });
  if (r.status !== 0)
    throw Error(r.error?.message || r.stderr || `Failed: ${command}`);
}

export function packageRelease(root = sourceRoot, { archiveHelper } = {}) {
  root = fs.realpathSync(root);
  const dist = path.join(root, "dist");
  fs.mkdirSync(dist, { recursive: true });
  if (fs.lstatSync(dist).isSymbolicLink())
    throw Error("Symlinked dist is forbidden");
  const out = path.join(dist, "packages");
  fs.mkdirSync(out, { recursive: true });
  if (fs.lstatSync(out).isSymbolicLink())
    throw Error("Symlinked packages directory is forbidden");
  const lockPath = path.join(out, ".packaging.lock");
  const lock = fs.openSync(lockPath, "wx", 0o600);
  try {
    // Invalidate old success metadata before inspecting inputs. A failed attempt
    // must not leave a previous successful manifest that appears current.
    for (const file of ["manifest.json", "SHA256SUMS"])
      fs.rmSync(path.join(out, file), { force: true });
    const manifest = JSON.parse(
      fs.readFileSync(path.join(dist, "manifest.json"), "utf8"),
    );
    if (!/^[A-Za-z0-9][A-Za-z0-9.+_-]{0,63}$/.test(manifest.version))
      throw Error("Invalid release version");
    const revision = spawnSync("git", ["rev-parse", "HEAD"], {
      cwd: root,
      encoding: "utf8",
      windowsHide: true,
    });
    if (
      revision.status !== 0 ||
      manifest.source_commit !== revision.stdout.trim() ||
      typeof manifest.source_dirty !== "boolean"
    )
      throw Error(
        "Build source revision does not match this checkout; rebuild binaries",
      );
    if (
      !Array.isArray(manifest.targets) ||
      manifest.targets.length !== targets.size
    )
      throw Error("All five build targets are required");
    const seen = new Set();
    for (const target of manifest.targets) {
      if (
        !target.ok ||
        targets.get(target.target) !== target.file ||
        seen.has(target.target)
      )
        throw Error("Missing, duplicate or invalid build target");
      seen.add(target.target);
      const file = path.join(dist, target.file);
      regular(file);
      if (
        !/^[a-f0-9]{64}$/.test(target.sha256) ||
        digest(file) !== target.sha256
      )
        throw Error(`Binary checksum mismatch: ${target.target}`);
    }
    const common = [...collect(path.join(root,"cmd","atlas-runner"),"cmd/atlas-runner"),...collect(path.join(root,"internal","sandbox"),"internal/sandbox")];
    for (const rel of requiredFiles) {
      const abs = path.join(root, rel);
      regular(abs);
      common.push({ abs, rel });
    }
    for (const dir of [
      "analyzers",
      "adapters",
      "pkg",
      "docs/licenses",
      "web/out",
    ])
      common.push(...collect(path.join(root, dir), dir));
    if (
      common.some(
        (f) =>
          /\.(node|dylib|dll|so(?:\.\d+)*)$/.test(f.rel) ||
          f.rel.split("/").includes("node_modules"),
      )
    )
      throw Error("Native build dependencies must not enter runtime archives");
    for (const needed of [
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
      "docs/licenses/inventory.json",
      "web/out/index.html",
      "web/out/third-party-notices.txt",
    ])
      if (!common.some((f) => f.rel === needed))
        throw Error(`Missing runtime payload: ${needed}`);
    const inventory = JSON.parse(
      fs.readFileSync(path.join(root, "docs/licenses/inventory.json"), "utf8"),
    );
    const names = new Set(common.map((f) => f.rel));
    if (
      !Array.isArray(inventory) ||
      !inventory.length ||
      inventory.some(
        (r) =>
          !Array.isArray(r.notices) ||
          !r.notices.length ||
          r.notices.some(
            (n) =>
              typeof n !== "string" ||
              path.basename(n) !== n ||
              !names.has("docs/licenses/" + n),
          ),
      )
    )
      throw Error("Incomplete dependency notice inventory");
    const instructions = path.join(sourceRoot, "docs/PACKAGE_README.md");
    regular(instructions);
    common.push({ abs: instructions, rel: "README.md" });
    const helperDir = fs.mkdtempSync(path.join(dist, ".archive-helper-"));
    const results = [];
    try {
      if (!archiveHelper) {
        archiveHelper = path.join(
          helperDir,
          process.platform === "win32" ? "archive.exe" : "archive",
        );
        run(
          process.env.ATLAS_GO || "go",
          ["build", "-trimpath", "-o", archiveHelper, "./scripts/archive"],
          sourceRoot,
        );
      }
      for (const target of manifest.targets) {
        const windows = target.target.startsWith("windows/"),
          format = windows ? "zip" : "tar.gz";
        const archive = `atlas-${manifest.version}-${target.target.replace("/", "-")}.${format}`,
          destination = path.join(out, archive);
        const stage = fs.mkdtempSync(path.join(dist, ".package-stage-"));
        const files = [
          ...common,
          {
            abs: path.join(dist, target.file),
            rel: windows ? "bin/atlas.exe" : "bin/atlas",
          },
        ];
        try {
          for (const file of files) {
            const dest = path.join(stage, file.rel);
            fs.mkdirSync(path.dirname(dest), { recursive: true });
            fs.copyFileSync(file.abs, dest);
          }
          fs.rmSync(destination, { force: true });
          run(
            archiveHelper,
            ["--source", stage, "--output", destination, "--format", format],
            sourceRoot,
          );
          results.push({
            target: target.target,
            archive,
            format,
            sha256: digest(destination),
            size_bytes: fs.statSync(destination).size,
            files: files.map((f) => f.rel).sort(),
            ok: true,
          });
          console.log(`Packaged ${archive}`);
        } finally {
          fs.rmSync(stage, { recursive: true, force: true });
        }
      }
    } finally {
      fs.rmSync(helperDir, { recursive: true, force: true });
    }
    const checksums = results.map((r) => `${r.sha256}  ${r.archive}`);
    const result = {
      schema_version: "1",
      version: manifest.version,
      source_commit: manifest.source_commit ?? null,
      source_dirty: manifest.source_dirty ?? null,
      packages: results,
    };
    fs.writeFileSync(path.join(out, "SHA256SUMS"), checksums.join("\n") + "\n");
    fs.writeFileSync(
      path.join(out, "manifest.json"),
      JSON.stringify(result, null, 2) + "\n",
    );
    return result;
  } finally {
    fs.closeSync(lock);
    fs.rmSync(lockPath, { force: true });
  }
}
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const result = packageRelease();
    console.log(
      `${result.packages.length} verified packages created with notices and SHA256SUMS.`,
    );
  } catch (e) {
    console.error(`Packaging failed: ${e.message}`);
    process.exitCode = 1;
  }
}

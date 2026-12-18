import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(import.meta.dirname, "..");
export const releaseSource = "dd0e5cdd89164aebbe5439adc984664d5adc9604";
export const releaseTag = "v0.1.0-beta.1";
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const nativeTarget = () =>
  `${{ win32: "windows", linux: "linux", darwin: "darwin" }[process.platform]}/${{ x64: "amd64", arm64: "arm64" }[process.arch]}`;

export function nativeEvidenceFilename(platform, arch) {
  const name = { win32: "windows", darwin: "darwin", linux: "linux" }[platform];
  const releaseArch = { x64: "amd64", arm64: "arm64" }[arch];
  if (!name || !releaseArch) throw Error("Unsupported native evidence target");
  return `package-smoke-${name}-${releaseArch}.json`;
}

function validateSelection(tag, source) {
  if (
    !/^v0\.1\.0-beta\.[1-9][0-9]*$/.test(tag) ||
    !/^[a-f0-9]{40}$/.test(source)
  )
    throw Error("Invalid release tag/source selection");
  if (tag === releaseTag && source !== releaseSource)
    throw Error("Original beta source cannot be replaced");
  return { tag, source };
}

function selectedRelease() {
  const tag = process.env.ATLAS_PUBLISHED_RELEASE_TAG;
  const source = process.env.ATLAS_PUBLISHED_SOURCE_SHA;
  if (!tag || !source)
    throw Error("Explicit release selection requires both tag and source SHA");
  return validateSelection(tag, source);
}

export function releaseProofFromMetadata(metadata, tag, source) {
  validateSelection(tag, source);
  const names = [
    "manifest.json",
    "SHA256SUMS",
    "sbom.cdx.json",
    ...[
      "linux-amd64",
      "linux-arm64",
      "darwin-amd64",
      "darwin-arm64",
      "windows-amd64",
    ].map(
      (target) =>
        `atlas-${tag.slice(1)}-${target}${target.startsWith("windows") ? ".zip" : ".tar.gz"}`,
    ),
  ];
  if (
    metadata.tag_name !== tag ||
    metadata.draft !== false ||
    metadata.prerelease !== true ||
    !Array.isArray(metadata.assets) ||
    metadata.assets.length !== names.length
  )
    throw Error("Published release metadata mismatch");
  const assets = names.map((name) => {
    const matches = metadata.assets.filter((asset) => asset.name === name);
    if (
      matches.length !== 1 ||
      !/^sha256:[a-f0-9]{64}$/.test(matches[0].digest) ||
      !Number.isSafeInteger(matches[0].size) ||
      matches[0].size < 1 ||
      matches[0].size > 32 * 1024 * 1024
    )
      throw Error("Published release asset identity invalid");
    return { name, bytes: matches[0].size, sha256: matches[0].digest.slice(7) };
  });
  return { tag, source_commit: source, assets };
}

export function validatePublishedManifest(
  manifest,
  sums,
  target,
  proof,
  { tag = releaseTag, source = releaseSource } = {},
) {
  validateSelection(tag, source);
  if (
    manifest.source_commit !== source ||
    manifest.source_dirty !== false ||
    manifest.version !== tag.slice(1)
  )
    throw Error("Release source/version mismatch");
  const matches = manifest.packages?.filter((p) => p.target === target);
  if (matches?.length !== 1) throw Error("Native target absent or duplicated");
  const pkg = matches[0];
  const suffix = target === "windows/amd64" ? ".zip" : ".tar.gz";
  if (
    pkg.archive !==
    `atlas-${manifest.version}-${target.replace("/", "-")}${suffix}`
  )
    throw Error("Unexpected native archive name");
  const expected = proof.assets.find((a) => a.name === pkg.archive);
  if (
    !expected ||
    pkg.sha256 !== expected.sha256 ||
    pkg.size_bytes !== expected.bytes
  )
    throw Error("Published asset identity changed");
  const lines = sums
    .trim()
    .split(/\r?\n/)
    .map((line) => line.match(/^([a-f0-9]{64}) {2}([a-zA-Z0-9._-]+)$/));
  if (
    lines.some((line) => !line) ||
    lines.filter((line) => line[2] === pkg.archive).length !== 1 ||
    !lines.some((line) => line[2] === pkg.archive && line[1] === pkg.sha256)
  )
    throw Error("Archive checksum missing or inconsistent");
  return pkg;
}

export async function downloadVerifiedAsset(
  asset,
  destination,
  fetcher = fetch,
  tag = releaseTag,
) {
  if (!/^v0\.1\.0-beta\.[1-9][0-9]*$/.test(tag))
    throw Error("Invalid release tag selection");
  if (
    !/^[a-zA-Z0-9._-]+$/.test(asset.name) ||
    !/^[a-f0-9]{64}$/.test(asset.sha256) ||
    !Number.isSafeInteger(asset.bytes) ||
    asset.bytes < 1 ||
    asset.bytes > 32 * 1024 * 1024
  )
    throw Error("Invalid asset identity");
  const url = `https://github.com/DevChiniwala/atlas/releases/download/${tag}/${asset.name}`;
  // Deliberately anonymous: no credential header, SDK auth or transcript data.
  const response = await fetcher(url, { signal: AbortSignal.timeout(60000) });
  if (response.status !== 200 || !response.body)
    throw Error("Anonymous asset download failed");
  const chunks = [];
  let count = 0;
  for await (const chunk of response.body) {
    count += chunk.length;
    if (count > asset.bytes) throw Error("Published asset size exceeded");
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  if (bytes.length !== asset.bytes || digest(bytes) !== asset.sha256)
    throw Error("Published asset hash/size mismatch");
  const file = path.join(destination, asset.name);
  fs.writeFileSync(file, bytes, { flag: "wx" });
  return {
    name: asset.name,
    bytes: bytes.length,
    sha256: digest(bytes),
    anonymous: true,
  };
}

function run(command, args, cwd, timeout = 120000, env = process.env) {
  const result = spawnSync(command, args, {
    cwd,
    env,
    encoding: "utf8",
    windowsHide: true,
    timeout,
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.status !== 0)
    throw Error(
      `Published release command failed: ${path.basename(command)} (exit ${result.status ?? "not started"}); raw provider output withheld`,
    );
  return result.stdout;
}

// The PR-only rehearsal uses the same downloaded, attested archive after
// the tagged package smoke has completed. Only JSON reports are uploaded.
export function stageUpgradeInput(file, out, proof) {
  const name = path.basename(file);
  const asset = proof.assets.find((entry) => entry.name === name);
  if (
    proof.tag !== "v0.1.0-beta.4" ||
    !/^atlas-0\.1\.0-beta\.4-(?:(?:linux|darwin)-(?:amd64|arm64)\.tar\.gz|windows-amd64\.zip)$/.test(name) ||
    !asset || !Number.isSafeInteger(asset.bytes) || asset.bytes < 1 ||
    asset.bytes > 32 * 1024 * 1024 || !fs.lstatSync(out).isDirectory()
  ) throw Error("Expected a native beta.4 package for upgrade");
  const stat = fs.lstatSync(file);
  if (!stat.isFile() || stat.size !== asset.bytes)
    throw Error("Upgrade archive changed after verification");
  const data = fs.readFileSync(file);
  if (digest(data) !== asset.sha256)
    throw Error("Upgrade archive changed after verification");
  fs.writeFileSync(path.join(out, "upgrade-input"), data, { flag: "wx", mode: 0o600 });
}

export async function publishedReleaseSmoke() {
  const { tag, source } = selectedRelease();
  if (run("git", ["rev-parse", `${tag}^{commit}`], root).trim() !== source)
    throw Error("Selected tag does not resolve to the pinned source SHA");
  const harness = {
    source: run("git", ["rev-parse", "HEAD"], root).trim(),
    source_dirty: run("git", ["status", "--porcelain"], root).trim() !== "",
    script_sha256: digest(fs.readFileSync(import.meta.filename)),
  };
  const target = nativeTarget();
  if (
    process.env.ATLAS_PUBLISHED_TARGET &&
    process.env.ATLAS_PUBLISHED_TARGET !== target.replace("/", "-")
  )
    throw Error("Runner architecture does not match requested native target");
  if (!/^(linux|darwin)\/(amd64|arm64)$|^windows\/amd64$/.test(target))
    throw Error("Unsupported native release target");
  const proof =
    tag === releaseTag
      ? JSON.parse(
          fs.readFileSync(
            path.join(root, "docs/evidence/beta-release-verification.json"),
            "utf8",
          ),
        )
      : releaseProofFromMetadata(
          JSON.parse(
            run(
              "gh",
              ["api", `repos/DevChiniwala/atlas/releases/tags/${tag}`],
              root,
            ),
          ),
          tag,
          source,
        );
  if (proof.tag !== tag || proof.source_commit !== source)
    throw Error("Pinned release proof mismatch");
  const temp = fs.mkdtempSync(
    path.join(os.tmpdir(), "atlas-published-release-"),
  );
  const packages = path.join(temp, "dist/packages");
  fs.mkdirSync(packages, { recursive: true });
  fs.mkdirSync(path.join(temp, "docs/evidence"), { recursive: true });
  fs.mkdirSync(path.join(temp, "scripts"));
  const downloads = [],
    attestations = [];
  const started = new Date().toISOString();
  let completed = false;
  try {
    const archive = `atlas-${tag.slice(1)}-${target.replace("/", "-")}${target.startsWith("windows/") ? ".zip" : ".tar.gz"}`;
    for (const name of ["manifest.json", "SHA256SUMS", archive]) {
      const asset = proof.assets.find((a) => a.name === name);
      if (!asset) throw Error("Release proof asset absent");
      downloads.push(await downloadVerifiedAsset(asset, packages, fetch, tag));
      const result = JSON.parse(
        run(
          "gh",
          [
            "attestation",
            "verify",
            path.join(packages, name),
            "--repo",
            "DevChiniwala/atlas",
            "--signer-workflow",
            "DevChiniwala/atlas/.github/workflows/release.yml",
            "--source-ref",
            `refs/tags/${tag}`,
            "--source-digest",
            source,
            "--format",
            "json",
          ],
          root,
        ),
      );
      if (!Array.isArray(result) || result.length === 0)
        throw Error("Attestation proof absent");
      attestations.push({ name, verified: true, records: result.length });
    }
    validatePublishedManifest(
      JSON.parse(fs.readFileSync(path.join(packages, "manifest.json"), "utf8")),
      fs.readFileSync(path.join(packages, "SHA256SUMS"), "utf8"),
      target,
      proof,
      { tag, source },
    );
    // Execute the exact release's original check script, not a newer replacement.
    const script = run(
      "git",
      ["show", `${source}:scripts/package-smoke.mjs`],
      root,
    );
    fs.writeFileSync(path.join(temp, "scripts/package-smoke.mjs"), script);
    const packageEnv = { ...process.env };
    for (const name of [
      "GH_TOKEN",
      "GITHUB_TOKEN",
      "ATLAS_OPENCRAWL_TOKEN",
      "OPENAI_API_KEY",
      "ANTHROPIC_API_KEY",
      "CODEX_ACCESS_TOKEN",
      "ATLAS_PACKAGE_TEST_IMAGE",
    ])
      delete packageEnv[name];
    run(
      process.execPath,
      ["scripts/package-smoke.mjs"],
      temp,
      1200000,
      packageEnv,
    );
    const report = JSON.parse(
      fs.readFileSync(
        path.join(
          temp,
          "docs/evidence",
          nativeEvidenceFilename(process.platform, process.arch),
        ),
        "utf8",
      ),
    );
    if (
      report.source_commit !== source ||
      report.source_dirty !== false ||
      report.package !== archive ||
      report.checks.length !== 15 ||
      report.commands.some((c) => c.exit_code !== 0)
    )
      throw Error("Native package evidence incomplete");
    if (process.env.ATLAS_STAGE_UPGRADE_INPUT === "1") {
      stageUpgradeInput(path.join(packages, archive), path.join(root, "dist"), proof);
    }
    completed = true;
    return {
      schema_version: "1",
      started_at: started,
      completed_at: new Date().toISOString(),
      completed,
      target,
      tag,
      release_source: source,
      harness_source: harness.source,
      harness_source_dirty: harness.source_dirty,
      harness_script_sha256: harness.script_sha256,
      node: process.version,
      downloads,
      attestations,
      tagged_script_sha256: digest(script),
      native_checks: report.checks,
      commands: report.commands.map((c) => ({
        executable: path.basename(c.command),
        first_argument: c.args[0],
        exit_code: c.exit_code,
        duration_ms: c.duration_ms,
      })),
      scope:
        "Actual published native package; static CLI and mock MCP checks, not a dependency security clearance, authenticated provider or Docker result",
    };
  } finally {
    // This function owns this exact mkdtemp directory; never touches the source checkout.
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

function isMainInvocation(url, entry = process.argv[1]) {
  if (!entry) return false;
  try {
    return fs.realpathSync(fileURLToPath(url)) === fs.realpathSync(entry);
  } catch {
    return false;
  }
}

if (isMainInvocation(import.meta.url)) {
  const out = path.join(root, "dist");
  fs.mkdirSync(out, { recursive: true });
  const file = path.join(
    out,
    `published-release-${process.platform}-${process.arch}.json`,
  );
  // Invalidate prior success even when selection parsing itself fails.
  const started = { completed: false, started_at: new Date().toISOString() };
  fs.writeFileSync(file, JSON.stringify(started) + "\n");
  const selected = selectedRelease();
  fs.writeFileSync(
    file,
    JSON.stringify({
      ...started,
      tag: selected.tag,
    }) + "\n",
  );
  const report = await publishedReleaseSmoke();
  fs.writeFileSync(file, JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify(report));
}

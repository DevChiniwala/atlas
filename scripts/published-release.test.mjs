import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import {
  nativeEvidenceFilename,
  stageUpgradeInput,
  releaseProofFromMetadata,
  validatePublishedManifest,
  downloadVerifiedAsset,
  releaseSource,
} from "./published-release-smoke.mjs";

test("stage only the verified beta.4 archive for a separate upgrade job", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "atlas-upgrade-input-"));
  const name = "atlas-0.1.0-beta.4-linux-amd64.tar.gz";
  const file = path.join(dir, name);
  const destination = path.join(dir, "upgrade-input");
  t.after(() => {
    for (const path of [file, destination]) fs.rmSync(path, { force: true });
    fs.rmdirSync(dir);
  });
  const bytes = Buffer.from("fixture");
  const asset = { name, bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
  const proof = { tag: "v0.1.0-beta.4", assets: [asset] };
  fs.writeFileSync(file, "changed");
  assert.throws(() => stageUpgradeInput(file, dir, proof), /changed/);
  fs.writeFileSync(file, bytes);
  assert.throws(() => stageUpgradeInput(file, dir, { ...proof, tag: "v0.1.0-beta.3" }));
  assert.throws(() => stageUpgradeInput(file, dir, { ...proof, assets: [] }));
  assert.ok(!fs.existsSync(destination));
  stageUpgradeInput(file, dir, proof);
  assert.deepEqual(fs.readFileSync(destination), bytes);
  assert.throws(() => stageUpgradeInput(file, dir, proof), { code: "EEXIST" });
});

test("explicit later releases require complete published metadata without replacing beta.1 identity", () => {
  const tag = "v0.1.0-beta.2",
    source = "b".repeat(40);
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
        `atlas-0.1.0-beta.2-${target}${target.startsWith("windows") ? ".zip" : ".tar.gz"}`,
    ),
  ];
  const metadata = {
    tag_name: tag,
    draft: false,
    prerelease: true,
    assets: names.map((name) => ({
      name,
      size: 1,
      digest: "sha256:" + "c".repeat(64),
      browser_download_url: "https://untrusted.invalid/ignored",
    })),
  };
  const proof = releaseProofFromMetadata(metadata, tag, source);
  assert.equal(proof.source_commit, source);
  assert.equal(proof.assets.length, 8);
  const pkg = {
    target: "linux/arm64",
    archive: "atlas-0.1.0-beta.2-linux-arm64.tar.gz",
    sha256: "c".repeat(64),
    size_bytes: 1,
  };
  const manifest = {
    version: "0.1.0-beta.2",
    source_commit: source,
    source_dirty: false,
    packages: [pkg],
  };
  const sums = `${pkg.sha256}  ${pkg.archive}\n`;
  assert.equal(
    validatePublishedManifest(manifest, sums, pkg.target, proof, {
      tag,
      source,
    }),
    pkg,
  );
  assert.throws(() =>
    validatePublishedManifest(manifest, sums, pkg.target, proof),
  );
  assert.ok(
    proof.assets.every(
      (asset) => !Object.hasOwn(asset, "browser_download_url"),
    ),
  );
  for (const delta of [
    { tag_name: "v0.1.0-beta.1" },
    { draft: true },
    { prerelease: false },
    { assets: [] },
    { assets: [...metadata.assets, metadata.assets[0]] },
  ])
    assert.throws(() =>
      releaseProofFromMetadata({ ...metadata, ...delta }, tag, source),
    );
  for (const asset of [
    { ...metadata.assets[0], size: 33 * 1024 * 1024 },
    { ...metadata.assets[0], digest: "wrong" },
    { ...metadata.assets[0], name: "../escape" },
  ])
    assert.throws(() =>
      releaseProofFromMetadata(
        { ...metadata, assets: [asset, ...metadata.assets.slice(1)] },
        tag,
        source,
      ),
    );
  assert.throws(() =>
    releaseProofFromMetadata(metadata, "v0.1.0-beta.1", source),
  );
  assert.throws(() =>
    releaseProofFromMetadata(metadata, "../PRIVATE_SENTINEL", source),
  );
});

test("explicit later release download uses only the fixed repository and selected tag", async () => {
  const directory = fs.mkdtempSync(
    path.join(os.tmpdir(), "atlas-release-selection-"),
  );
  try {
    const bytes = Buffer.from("fixture");
    const asset = {
      name: "manifest.json",
      bytes: bytes.length,
      sha256: createHash("sha256").update(bytes).digest("hex"),
      browser_download_url: "https://untrusted.invalid/ignored",
    };
    let called = 0;
    const mock = async (url, options) => {
      called++;
      assert.equal(
        url,
        "https://github.com/DevChiniwala/atlas/releases/download/v0.1.0-beta.2/manifest.json",
      );
      assert.equal(options.headers, undefined);
      return new Response(bytes);
    };
    await downloadVerifiedAsset(asset, directory, mock, "v0.1.0-beta.2");
    await assert.rejects(
      downloadVerifiedAsset(asset, directory, mock, "../../PRIVATE_SENTINEL"),
    );
    assert.equal(called, 1);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("missing, invalid or incomplete release selection refuses before Git/download or reporting values", () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "atlas-release-denial-"));
  const script = path.join(temp, "scripts/published-release-smoke.mjs");
  const output = path.join(
    temp,
    `dist/published-release-${process.platform}-${process.arch}.json`,
  );
  fs.mkdirSync(path.dirname(script), { recursive: true });
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.copyFileSync(
    path.join(import.meta.dirname, "published-release-smoke.mjs"),
    script,
  );
  try {
    const alias = path.join(temp, "alias");
    fs.symlinkSync(
      path.dirname(script),
      alias,
      process.platform === "win32" ? "junction" : "dir",
    );
    for (const [selection, message] of [
      [
        { ATLAS_PUBLISHED_RELEASE_TAG: "", ATLAS_PUBLISHED_SOURCE_SHA: "" },
        "Explicit release selection requires both tag and source SHA",
      ],
      [
        {
          ATLAS_PUBLISHED_RELEASE_TAG: "",
          ATLAS_PUBLISHED_SOURCE_SHA: "b".repeat(40),
        },
        "Explicit release selection requires both tag and source SHA",
      ],
      [
        {
          ATLAS_PUBLISHED_RELEASE_TAG: "v0.1.0-beta.2",
          ATLAS_PUBLISHED_SOURCE_SHA: "",
        },
        "Explicit release selection requires both tag and source SHA",
      ],
      [
        {
          ATLAS_PUBLISHED_RELEASE_TAG: "../PRIVATE_SENTINEL",
          ATLAS_PUBLISHED_SOURCE_SHA: "b".repeat(40),
        },
        "Invalid release tag/source selection",
      ],
      [
        {
          ATLAS_PUBLISHED_RELEASE_TAG: "v0.1.0-beta.2",
          ATLAS_PUBLISHED_SOURCE_SHA: "PRIVATE_SENTINEL",
        },
        "Invalid release tag/source selection",
      ],
      [
        {
          ATLAS_PUBLISHED_RELEASE_TAG: "v0.1.0-beta.1",
          ATLAS_PUBLISHED_SOURCE_SHA: "b".repeat(40),
        },
        "Original beta source cannot be replaced",
      ],
    ]) {
      for (const entry of [script, path.join(alias, path.basename(script))]) {
        fs.writeFileSync(
          output,
          JSON.stringify({ completed: true, old_run: true }),
        );
        const result = spawnSync(process.execPath, [entry], {
          env: { ...process.env, ...selection },
          encoding: "utf8",
          windowsHide: true,
          timeout: 10000,
        });
        assert.equal(result.status, 1);
        assert.equal(result.stdout, "");
        assert.ok(
          result.stderr.includes(message),
          "selection must fail before a Git/download attempt",
        );
        assert.ok(!result.stderr.includes("PRIVATE_SENTINEL"));
        assert.equal(
          JSON.parse(fs.readFileSync(output, "utf8")).completed,
          false,
          "invalid selections must invalidate prior success",
        );
        assert.ok(
          !fs.readFileSync(output, "utf8").includes("PRIVATE_SENTINEL"),
        );
      }
    }
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});

test("tagged package evidence maps Node win32 to the release windows name", () => {
  assert.equal(
    nativeEvidenceFilename("linux", "x64"),
    "package-smoke-linux-amd64.json",
  );
  assert.equal(
    nativeEvidenceFilename("darwin", "arm64"),
    "package-smoke-darwin-arm64.json",
  );
  assert.equal(
    nativeEvidenceFilename("win32", "x64"),
    "package-smoke-windows-amd64.json",
  );
  assert.equal(
    nativeEvidenceFilename("linux", "arm64"),
    "package-smoke-linux-arm64.json",
  );
  assert.equal(
    nativeEvidenceFilename("darwin", "x64"),
    "package-smoke-darwin-amd64.json",
  );
  assert.throws(() => nativeEvidenceFilename("unknown", "x64"));
});

test("published native checks refuse moved source, dirty provenance and mismatched assets", () => {
  const pkg = {
    target: "linux/arm64",
    archive: "atlas-0.1.0-beta.1-linux-arm64.tar.gz",
    sha256: "a".repeat(64),
    size_bytes: 123,
  };
  const manifest = {
    version: "0.1.0-beta.1",
    source_commit: releaseSource,
    source_dirty: false,
    packages: [pkg],
  };
  const proof = {
    assets: [{ name: pkg.archive, sha256: pkg.sha256, bytes: 123 }],
  };
  const sums = `${pkg.sha256}  ${pkg.archive}\n`;
  assert.equal(
    validatePublishedManifest(manifest, sums, pkg.target, proof),
    pkg,
  );
  for (const delta of [
    { source_dirty: true },
    { source_commit: "0".repeat(40) },
    { packages: [pkg, pkg] },
    { version: "0.1.0-beta.2" },
  ])
    assert.throws(() =>
      validatePublishedManifest(
        { ...manifest, ...delta },
        sums,
        pkg.target,
        proof,
      ),
    );
  for (const changed of [
    "",
    sums + sums,
    sums.replace(/^a/, "b"),
    "../arbitrary-command",
  ])
    assert.throws(() =>
      validatePublishedManifest(manifest, changed, pkg.target, proof),
    );
  assert.throws(() =>
    validatePublishedManifest(manifest, sums, "darwin/arm64", proof),
  );
  assert.throws(() =>
    validatePublishedManifest(manifest, sums, pkg.target, {
      assets: [{ ...proof.assets[0], bytes: 122 }],
    }),
  );
});

test("anonymous download enforces identity and bounded bytes before creating an executable asset", async () => {
  const directory = fs.mkdtempSync(
    path.join(os.tmpdir(), "atlas-download-test-"),
  );
  try {
    const body = Buffer.from("fixture archive");
    const asset = {
      name: "fixture.tar.gz",
      sha256: createHash("sha256").update(body).digest("hex"),
      bytes: body.length,
    };
    let called = 0;
    const mock = async (url, options) => {
      called++;
      assert.ok(
        url.startsWith(
          "https://github.com/DevChiniwala/atlas/releases/download/v0.1.0-beta.1/",
        ),
      );
      assert.equal(options.headers, undefined);
      return new Response(body);
    };
    await downloadVerifiedAsset(asset, directory, mock);
    assert.equal(called, 1);
    assert.deepEqual(fs.readFileSync(path.join(directory, asset.name)), body);
    for (const bad of [
      { ...asset, name: "../escape" },
      { ...asset, sha256: "invalid" },
      { ...asset, bytes: 33 * 1024 * 1024 },
    ])
      await assert.rejects(downloadVerifiedAsset(bad, directory, mock));
    assert.equal(called, 1);
    fs.unlinkSync(path.join(directory, asset.name));
    await assert.rejects(
      downloadVerifiedAsset(
        asset,
        directory,
        async () => new Response("too big".repeat(30)),
      ),
      /size exceeded/,
    );
    await assert.rejects(
      downloadVerifiedAsset(
        asset,
        directory,
        async () => new Response("wrong"),
      ),
      /mismatch/,
    );
    await assert.rejects(
      downloadVerifiedAsset(
        asset,
        directory,
        async () => new Response("denied", { status: 403 }),
      ),
      /download failed/,
    );
    assert.deepEqual(fs.readdirSync(directory), []);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import {
  nativeEvidenceFilename,
  validatePublishedManifest,
  downloadVerifiedAsset,
  releaseSource,
} from "./published-release-smoke.mjs";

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

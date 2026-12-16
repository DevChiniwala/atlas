import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { betaTag, betaVersion, targets } from "../web/release.mjs";
import { containerTests, readCandidate, sha256, verifyPromotion } from "./release-gate.mjs";

test("release refuses mismatched draft, package bytes and incomplete platform reports", (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "atlas-release-gate-"));
  t.after(() => fs.rmSync(directory, { force: true, recursive: true }));
  const source = "a".repeat(40);
  const binaryHash = "d".repeat(64);
  const packages = targets.map(([target, , extension]) => {
    const archive = "atlas-" + betaVersion + "-" + target + "." + extension;
    fs.writeFileSync(path.join(directory, archive), target);
    return { target: target.replace(/-(amd64|arm64)$/, "/$1"), archive, sha256: sha256(target) };
  });
  fs.writeFileSync(path.join(directory, "manifest.json"), JSON.stringify({ source_commit: source, source_dirty: false, version: betaVersion, packages }));
  fs.writeFileSync(path.join(directory, "SHA256SUMS"), packages.map((entry) => entry.sha256 + "  " + entry.archive).join("\n"));
  fs.writeFileSync(path.join(directory, "sbom.cdx.json"), "{}");
  const draft = {
    id: 123, tag_name: betaTag, target_commitish: source, prerelease: true, draft: true,
    assets: fs.readdirSync(directory).map((name) => {
      const bytes = fs.readFileSync(path.join(directory, name));
      return { name, size: bytes.length, digest: "sha256:" + sha256(bytes) };
    }),
  };
  const reports = packages.map((entry) => ({
    schema_version: 1, source, tag: betaTag, target: entry.target.replace("/", "-"),
    archive_sha256: entry.sha256, completed: true, engine_os: "linux",
    engine_arch: entry.target.split("/")[1], image: "sha256:" + "b".repeat(64),
    offline: [["CONTRACT_BREAK", "NOT_VERIFIED"], ["NO_DETECTED_CONFLICT", "NOT_VERIFIED"]],
    fixtures: Array.from({length: 5}, () => [["PASS", "PASS", "FAIL"], ["PASS", "PASS", "PASS"]]),
    container_tests: containerTests.slice(),
    browser: { verdict: "PASS", submissions: 2, cancellation: true },
    binary_sha256: binaryHash,
    upgrade: { completed: true, baseline: "v0.1.0-beta.4", original_preserved: true, unchanged_refs: true, candidate_source: source, candidate_binary_sha256: binaryHash },
  }));
  const verify = (runs = reports, release = draft) => verifyPromotion(directory, runs, release, betaTag, source);
  assert.equal(verify(), 123);
  assert.throws(() => verify(reports.slice(1)), /Five reports required/);
  assert.throws(() => verify([...reports.slice(0, 4), reports[0]]), /Expected one report/);
  assert.throws(() => verify(reports, { ...draft, target_commitish: "c".repeat(40) }));
  assert.throws(() => verify(reports, { ...draft, draft: false }));
  for (const invalid of [
    { source: "c".repeat(40) }, { completed: false }, { archive_sha256: "3".repeat(64) },
    { container_tests: containerTests.slice(1) }, { fixtures: [] }, { engine_arch: "other" },
    { browser: { verdict: "PASS", submissions: 1, cancellation: false } }, { binary_sha256: "1".repeat(64) },
  ]) assert.throws(() => verify([{ ...reports[0], ...invalid }, ...reports.slice(1)]));
  const changedAssets = draft.assets.map((entry, i) => i ? entry : { ...entry, digest: "sha256:" + "1".repeat(64) });
  assert.throws(() => verify(reports, { ...draft, assets: changedAssets }), /Draft digest mismatch/);
  for (const entry of packages.slice(1)) fs.unlinkSync(path.join(directory, entry.archive));
  const wanted = packages[0].target.replace("/", "-");
  assert.equal(readCandidate(directory, betaTag, source, wanted).archive, packages[0].archive);
  fs.writeFileSync(path.join(directory, packages[0].archive), "replacement");
  assert.throws(() => readCandidate(directory, betaTag, source, wanted), /Archive digest mismatch/);
});

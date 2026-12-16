import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { targets } from "../web/release.mjs";

export const containerTests = [
  "TestContainerDenialsAndIsolation",
  "TestExpiredContainerRecovery",
  "TestExactInputContainer",
  "TestRunnerOutputCannotImpersonateControl",
];

export const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const digest = /^[a-f0-9]{64}$/;
const commit = /^[a-f0-9]{40}$/;
const beta = /^v0\.1\.0-beta\.[1-9]\d*$/;
export function readCandidate(directory, tag, source, target) {
  assert.match(tag, beta);
  assert.match(source, commit);
  const version = tag.slice(1);
  const manifest = JSON.parse(fs.readFileSync(path.join(directory, "manifest.json"), "utf8"));
  assert.equal(manifest.source_commit, source);
  assert.equal(manifest.source_dirty, false);
  assert.equal(manifest.version, version);
  assert.equal(manifest.packages.length, targets.length);
  const sums = fs.readFileSync(path.join(directory, "SHA256SUMS"), "utf8").trim().split(/\r?\n/);
  assert.equal(sums.length, targets.length);
  const selected = targets.map(([platform, , extension]) => {
    const name = "atlas-" + version + "-" + platform + "." + extension;
    const found = manifest.packages.filter((entry) => entry.target?.replace("/", "-") === platform);
    assert.equal(found.length, 1, "Expected one package for " + platform);
    const entry = found[0];
    assert.equal(entry.archive, name);
    assert.match(entry.sha256, digest);
    assert.ok(sums.includes(entry.sha256 + "  " + name), "Checksum entry missing for " + platform);
    if (!target || target === platform) {
      const archive = path.join(directory, name);
      assert.ok(fs.lstatSync(archive).isFile(), "Expected a regular archive file");
      assert.equal(sha256(fs.readFileSync(archive)), entry.sha256, "Archive digest mismatch for " + platform);
    }
    return { ...entry, platform };
  });
  if (!target) return selected;
  const entry = selected.find((item) => item.platform === target);
  assert.ok(entry, "Unsupported native target");
  return entry;
}

export function verifyPromotion(directory, reports, draft, tag, source) {
  const packages = readCandidate(directory, tag, source);
  const names = packages.map((entry) => entry.archive).concat("manifest.json", "SHA256SUMS", "sbom.cdx.json");
  assert.deepEqual(fs.readdirSync(directory).sort(), names.slice().sort(), "Expected exactly eight release files");
  assert.equal(draft.tag_name, tag);
  assert.equal(draft.target_commitish, source);
  assert.equal(draft.prerelease, true);
  assert.equal(draft.draft, true);
  assert.ok(Number.isSafeInteger(draft.id) && draft.id > 0, "Invalid release ID");
  assert.deepEqual(draft.assets.map((asset) => asset.name).sort(), names.slice().sort(), "Draft assets changed");
  for (const asset of draft.assets) {
    const file = path.join(directory, asset.name);
    assert.ok(fs.lstatSync(file).isFile());
    const bytes = fs.readFileSync(file);
    assert.equal(asset.size, bytes.length);
    assert.equal(asset.digest, "sha256:" + sha256(bytes), "Draft digest mismatch");
  }

  assert.ok(Array.isArray(reports) && reports.length === packages.length, "Five reports required");
  for (const entry of packages) {
    const matches = reports.filter((report) => report?.target === entry.platform);
    assert.equal(matches.length, 1, "Expected one report for " + entry.platform);
    const report = matches[0];
    assert.equal(report.schema_version, 1);
    assert.equal(report.source, source);
    assert.equal(report.tag, tag);
    assert.equal(report.archive_sha256, entry.sha256, "Stale report for " + entry.platform);
    assert.equal(report.completed, true);
    assert.equal(report.engine_arch, entry.target.split("/")[1]);
    assert.equal(report.engine_os, "linux");
    assert.match(report.image, /^sha256:[a-f0-9]{64}$/);
    assert.deepEqual(report.offline, [["CONTRACT_BREAK", "NOT_VERIFIED"], ["NO_DETECTED_CONFLICT", "NOT_VERIFIED"]]);
    assert.equal(report.fixtures.length, 5);
    for (const fixture of report.fixtures) {
      assert.deepEqual(fixture, [["PASS", "PASS", "FAIL"], ["PASS", "PASS", "PASS"]]);
    }
    assert.deepEqual(report.container_tests, containerTests);
    assert.deepEqual(report.browser, { verdict: 'PASS', submissions: 2, cancellation: true });
    assert.deepEqual(report.browser, { verdict: 'PASS', submissions: 2, cancellation: true });
    assert.equal(report.upgrade?.completed, true);
    assert.equal(report.upgrade?.baseline, "v0.1.0-beta.4");
    assert.equal(report.upgrade?.original_preserved, true);
    assert.equal(report.upgrade?.unchanged_refs, true);
    assert.equal(report.upgrade?.candidate_source, source);
    assert.match(report.upgrade?.candidate_binary_sha256, digest);
    assert.equal(report.upgrade.candidate_binary_sha256, report.binary_sha256);
  }
  return draft.id;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [directory, reportFile, draftFile, tag, source] = process.argv.slice(2);
  const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
  console.log(verifyPromotion(directory, read(reportFile), read(draftFile), tag, source));
}

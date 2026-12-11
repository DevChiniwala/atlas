import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";

const root = path.resolve(import.meta.dirname, "..");
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "atlas-secret-scan-control-"));
// These are synthetic scanner controls, never usable credentials. A permutation
// of distinct base62 characters has predictable entropy above the pinned rule's
// threshold; random hex occasionally falls below it and makes this test flaky.
const alphabet = Array.from({ length: 62 }, (_, i) =>
  String.fromCharCode(i < 26 ? 65 + i : i < 52 ? 97 + i - 26 : 48 + i - 52),
).join("");
const synthetic = (length, offset) => Array.from(
  { length }, (_, i) => alphabet[(i * 17 + offset) % alphabet.length],
).join("");
try {
  fs.mkdirSync(path.join(temp, "docs/evidence"), { recursive: true });
  const file = path.join(temp, "docs/evidence/control.json");
  const report = path.join(temp, "report.json");
  const scan = () => spawnSync(process.env.ATLAS_GITLEAKS || "gitleaks", [
    "dir", temp, "--config", path.join(root, ".gitleaks.toml"), "--redact=100",
    "--report-format", "json", "--report-path", report, "--no-banner",
  ], { encoding: "utf8", windowsHide: true, timeout: 30000 });
  fs.writeFileSync(file, JSON.stringify({ symbol_key: randomBytes(32).toString("hex") }));
  assert.equal(scan().status, 0, "A deterministic symbol hash must not be a credential finding");
  // Synthetic, generated at runtime, never transmitted or printed. Keep it on
  // the same line and in the same evidence file as the allowed symbol hash.
  fs.writeFileSync(file, JSON.stringify({ symbol_key: randomBytes(32).toString("hex"), api_key: "ghp_" + synthetic(36, 7), service_api_key: synthetic(48, 23) }));
  assert.equal(scan().status, 1, "The hash exception must not suppress a nearby credential");
  const findings = JSON.parse(fs.readFileSync(report, "utf8"));
  assert.ok(findings.some((finding) => finding.RuleID === "github-pat"));
  assert.ok(findings.some((finding) => finding.RuleID === "generic-api-key"));
  assert.ok(findings.every((finding) => finding.Secret === "REDACTED"));
  console.log(JSON.stringify({ checks: ["symbol SHA256 exception", "nearby synthetic GitHub credential detected", "nearby generic credential detected", "scanner report redacted"], status: "PASS" }));
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}

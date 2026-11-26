import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

const root = path.resolve(import.meta.dirname, "..");
const file = path.resolve(root, process.argv[2] || "dist/manifest.json");
const manifest = JSON.parse(fs.readFileSync(file, "utf8"));
assert.equal(
  manifest.source_dirty,
  false,
  "CI packages require a clean source fingerprint; generate evidence after the build",
);
assert.equal(
  manifest.source_commit,
  execFileSync("git", ["rev-parse", "HEAD"], {
    cwd: root,
    encoding: "utf8",
    windowsHide: true,
  }).trim(),
  "Build source must match the current checkout",
);
console.log("Clean build provenance matches Git HEAD");

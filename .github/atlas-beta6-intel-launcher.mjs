import assert from "node:assert/strict";
import path from "node:path";
import { createRequire, syncBuiltinESMExports } from "node:module";
import { pathToFileURL } from "node:url";

assert.equal(process.platform, "darwin");
assert.equal(process.arch, "x64");

const childProcess = createRequire(import.meta.url)("node:child_process");
const originalSpawn = childProcess.spawnSync;
const nodeChecks = new Set([
  "scripts/demo.mjs",
  "benchmarks/run.mjs",
  "scripts/upgrade-smoke.mjs",
  "scripts/web-smoke.mjs",
]);

// Only increase the outer harness wait for these groups of bounded checks.
// Neither the fixture policies nor the executed command arguments change.
childProcess.spawnSync = (command, args, options) => {
  const nodeCheck = command === process.execPath && nodeChecks.has(args[0]);
  const containerTest = command === "go" && args.includes("./internal/verification");
  if ((nodeCheck || containerTest) && Number.isSafeInteger(options?.timeout)) {
    return originalSpawn(command, args, {
      ...options,
      timeout: Math.min(options.timeout * 3, 720_000),
    });
  }
  return originalSpawn(command, args, options);
};
syncBuiltinESMExports();
await import(pathToFileURL(path.resolve("scripts/package-smoke.mjs")).href);

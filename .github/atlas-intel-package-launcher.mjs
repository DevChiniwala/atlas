import assert from "node:assert/strict";
import path from "node:path";
import { createRequire, syncBuiltinESMExports } from "node:module";
import { pathToFileURL } from "node:url";

assert.equal(process.platform, "darwin");
assert.equal(process.arch, "x64");

const require = createRequire(import.meta.url);
const childProcess = require("node:child_process");
const originalSpawn = childProcess.spawnSync;
const nodeChecks = new Set([
  "scripts/demo.mjs",
  "benchmarks/run.mjs",
  "scripts/upgrade-smoke.mjs",
  "scripts/web-smoke.mjs",
]);

// A hosted Intel VM can need extra time to run several bounded checks in
// sequence. Extend only the package harness's wait for these processes.
childProcess.spawnSync = (command, args, options) => {
  const build = command === "docker" && args[0] === "build";
  if (build) {
    const first = originalSpawn(command, args, options);
    const compilerCrash = /signal SIGSEGV|fatal error: (?:fault|runtime: split stack overflow)/;
    if (first.status !== 0 && compilerCrash.test(first.stderr ?? "")) {
      console.error("Intel verifier image build hit a compiler crash. Retrying the same build once.");
      return originalSpawn(command, args, options);
    }
    return first;
  }
  const nodeCheck = command === process.execPath && nodeChecks.has(args[0]);
  const containerRegressions = command === "go" && args.includes("./internal/verification");
  if ((nodeCheck || containerRegressions) && Number.isSafeInteger(options?.timeout)) {
    const timeout = Math.min(options.timeout * 3, 720_000);
    const browser = nodeCheck && args[0] === "scripts/web-smoke.mjs";
    const probe = path.join(import.meta.dirname, "atlas-intel-browser-probe.mjs");
    const observed = browser ? ["--import", probe, ...args] : args;
    const result = originalSpawn(command, observed, { ...options, timeout });
    if (browser && result.status === 0) {
      for (const line of result.stderr.split(/\r?\n/)) {
        if (line.startsWith('{"preflightDiagnostic":')) console.error(line);
      }
    }
    return result;
  }
  return originalSpawn(command, args, options);
};
syncBuiltinESMExports();
await import(pathToFileURL(path.resolve("scripts/package-smoke.mjs")).href);

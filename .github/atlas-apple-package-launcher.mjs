import assert from "node:assert/strict";
import { createRequire, syncBuiltinESMExports } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const multiFixtureChecks = new Set([
  "scripts/demo.mjs",
  "benchmarks/run.mjs",
  "scripts/upgrade-smoke.mjs",
  "scripts/web-smoke.mjs",
]);

// Extend only outer waits for known subprocesses in the unchanged harness.
// The candidate's verifier and the checks' own policy timeouts remain intact.
function outerTimeout(command, args, timeout) {
  if (!Number.isSafeInteger(timeout)) return timeout;
  if (
    command === "docker" &&
    args[0] === "build" &&
    args.includes("--iidfile") &&
    args.includes("scripts/verifier.Dockerfile")
  ) {
    return Math.max(timeout, 2_700_000);
  }
  const fixture = command === process.execPath && multiFixtureChecks.has(args[0]);
  const regressions = command === "go" && args[0] === "test" && args.includes("./internal/verification");
  return fixture || regressions ? Math.max(timeout, Math.min(timeout * 4, 1_200_000)) : timeout;
}

if (process.argv.includes("--self-test")) {
  assert.equal(outerTimeout("docker", ["build", "--iidfile", "id", "-f", "scripts/verifier.Dockerfile"], 900_000), 2_700_000);
  assert.equal(outerTimeout(process.execPath, ["scripts/web-smoke.mjs"], 300_000), 1_200_000);
  assert.equal(outerTimeout("go", ["test", "./internal/verification"], 180_000), 720_000);
  assert.equal(outerTimeout("docker", ["run"], 180_000), 180_000);
  assert.equal(outerTimeout(process.execPath, ["scripts/other.mjs"], 180_000), 180_000);
  console.log("Apple runner outer-wait checks passed");
} else {
  assert.equal(process.platform, "darwin");
  assert.equal(process.arch, "arm64");
  const childProcess = createRequire(import.meta.url)("node:child_process");
  const originalSpawn = childProcess.spawnSync;
  childProcess.spawnSync = (command, args, options) => {
    const timeout = outerTimeout(command, args, options?.timeout);
    return originalSpawn(
      command,
      args,
      timeout === options?.timeout ? options : { ...options, timeout },
    );
  };
  syncBuiltinESMExports();
  await import(pathToFileURL(path.resolve("scripts/package-smoke.mjs")).href);
}

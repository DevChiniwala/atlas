import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");
const goExe = process.env.ATLAS_GO || "go";
const commands = [
  [goExe, ["test", "-v", "-count=1", "./..."]],
  [goExe, ["vet", "./..."]],
  [
    goExe,
    [
      "build",
      "-o",
      process.platform === "win32" ? "bin/atlas.exe" : "bin/atlas",
      "./cmd/atlas",
    ],
  ],
  [
    "node",
    [
      "--test",
      "analyzers/typescript/*.test.mjs",
      "adapters/opencrawl/*.test.mjs",
      "adapters/mcp/*.test.mjs",
      "pkg/protocol/*.test.mjs",
      "benchmarks/*.test.mjs",
      "scripts/next.test.mjs",
      "scripts/scenario.test.mjs",
      "scripts/package.test.mjs",
      "scripts/licenses.test.mjs",
      "scripts/publication.test.mjs",
      "scripts/release.test.mjs",
      "scripts/web-notices.test.mjs",
      "scripts/ci-evidence.test.mjs",
    ],
  ],
  ["node", [path.join(root, "scripts/next.mjs"), "build"]],
];
const results = [];
let failed = false;
for (let i = 0; i < commands.length; i++) {
  const [command, args] = commands[i];
  console.log(`Running ${command} ${args.join(" ")}`);
  const started = new Date().toISOString();
  const r = spawnSync(command, args, {
    cwd: i === 4 ? path.join(root, "web") : root,
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
    encoding: "utf8",
    timeout: 300000,
    maxBuffer: 8 * 1024 * 1024,
    windowsHide: true,
  });
  results.push({
    command,
    args,
    started_at: started,
    exit_code: r.status,
    stdout: r.stdout,
    stderr: r.stderr,
    error: r.error?.message,
  });
  if (r.status !== 0) {
    failed = true;
    console.error(r.stderr || r.stdout);
    break;
  }
}
fs.mkdirSync(path.join(root, "docs/evidence"), { recursive: true });
fs.writeFileSync(
  path.join(root, "docs/evidence/checks.json"),
  JSON.stringify(
    {
      executed_at: new Date().toISOString(),
      platform: process.platform,
      node: process.version,
      verifier_image: process.env.ATLAS_TEST_IMAGE || null,
      results,
    },
    null,
    2,
  ),
);
console.log(
  failed
    ? "FAILED; inspect docs/evidence/checks.json"
    : "All recorded checks passed",
);
process.exitCode = failed ? 1 : 0;

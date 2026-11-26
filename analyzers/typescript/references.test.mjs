import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { analyze, compare } from "./worker.mjs";

const json = (value) => JSON.stringify(value);
const compilerOptions = {
  strict: true,
  target: "es2022",
  module: "nodenext",
  composite: true,
  rootDir: "src",
  outDir: "lib",
};
const auth = "export interface AuthResponse { userId:string }";
const caller =
  "import type {AuthResponse} from '../../api/src/index'; export const get=(r:AuthResponse)=>r.userId;";
const fixture = () => ({
  "tsconfig.json": json({
    files: [],
    references: [{ path: "./packages/app" }],
  }),
  "packages/api/tsconfig.json": json({
    compilerOptions,
    include: ["src/**/*.ts"],
  }),
  "packages/app/tsconfig.json": json({
    compilerOptions,
    include: ["src/**/*.ts"],
    references: [{ path: "../api" }],
  }),
  "packages/api/src/auth.ts": auth,
  "packages/api/src/index.ts": "export type {AuthResponse} from './auth';",
  "packages/app/src/client.ts": "export {};",
});
const snapshots = (compatible) => {
  const base = fixture();
  const left = {
    ...base,
    "packages/api/src/auth.ts": compatible
      ? "export interface AuthResponse { userId:string; subjectId?:string }"
      : "export interface AuthResponse { subjectId:string }",
  };
  const right = { ...base, "packages/app/src/client.ts": caller };
  return {
    base,
    left,
    right,
    candidate: {
      ...right,
      "packages/api/src/auth.ts": left["packages/api/src/auth.ts"],
    },
  };
};

test("referenced branches pass separately; cross-project contract break has original-source evidence", () => {
  const report = compare(snapshots(false));
  assert.equal(report.classification, "CONTRACT_BREAK");
  for (const name of ["base", "left", "right"])
    assert.deepEqual(report.states[name].diagnostics, []);
  assert.ok(
    report.introduced.some(
      (d) =>
        d.code === 2339 &&
        d.path === "packages/app/src/client.ts" &&
        d.message.includes("userId"),
    ),
  );
  const change = report.changes.find(
    (c) => c.name === "AuthResponse" && c.path === "packages/api/src/auth.ts",
  );
  assert.ok(
    change.consumers.some(
      (d) =>
        d.from.path === "packages/app/src/client.ts" &&
        d.to.line === 1 &&
        d.via.source_mapping === "unique-declaration-name",
    ),
  );
  const state = report.states.right;
  assert.deepEqual(state.configuration.program_files, [
    "packages/api/src/auth.ts",
    "packages/api/src/index.ts",
    "packages/app/src/client.ts",
  ]);
  assert.equal(state.configuration.projects.length, 3);
  assert.equal(state.configuration.generated_declarations.length, 3);
  for (const output of state.configuration.generated_declarations) {
    assert.equal(output.source_files.length, 1);
    assert.match(output.sha256, /^[a-f0-9]{64}$/);
  }
  assert.ok(!state.symbols.some((s) => s.path.includes("/lib/")));
});

test("compatible referenced API evolution passes without trusting tracked stale declarations", () => {
  const inputs = snapshots(true);
  const stale = "export interface AuthResponse { subjectId: number }\n";
  for (const files of Object.values(inputs))
    files["packages/api/lib/auth.d.ts"] = stale;
  const before = JSON.stringify(inputs);
  const report = compare(inputs);
  assert.equal(report.classification, "NO_DETECTED_CONFLICT");
  assert.equal(JSON.stringify(inputs), before);
  const generated =
    report.states.candidate.configuration.generated_declarations.find(
      (d) => d.path === "packages/api/lib/auth.d.ts",
    );
  assert.notEqual(
    generated.sha256,
    createHash("sha256").update(stale).digest("hex"),
  );
  const broken = snapshots(false);
  // A stale output still exposing userId must not conceal the source rename.
  for (const files of Object.values(broken))
    files["packages/api/lib/auth.d.ts"] = auth;
  assert.equal(compare(broken).classification, "CONTRACT_BREAK");
});

test("per-project options and custom config filenames match a fresh native tsc build", (t) => {
  const root = fs.mkdtempSync(
    path.join(os.tmpdir(), "atlas reference Å-"),
  );
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const files = fixture();
  files["packages/api/build settings.json"] = files["packages/api/tsconfig.json"];
  delete files["packages/api/tsconfig.json"];
  files["packages/app/tsconfig.json"] = json({
    compilerOptions: { ...compilerOptions, strict: false },
    include: ["src/**/*.ts"],
    references: [{ path: "../api/build settings.json" }],
  });
  files["packages/app/src/client.ts"] =
    caller + " export function implicit(value){return value;}";
  const write = () => {
    for (const [name, text] of Object.entries(files)) {
      const target = path.join(root, name);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, text);
    }
  };
  const require = createRequire(import.meta.url),
    tsc = require.resolve("typescript/bin/tsc");
  const native = () =>
    spawnSync(
      process.execPath,
      [tsc, "--build", "--force", "--pretty", "false"],
      { cwd: root, encoding: "utf8", timeout: 30000 },
    );
  write();
  let run = native();
  assert.equal(run.status, 0, run.stdout + run.stderr);
  let state = analyze(files);
  assert.deepEqual(state.limitations, []);
  assert.deepEqual(state.diagnostics, []);
  const output = state.configuration.generated_declarations.find(
    (d) => d.path === "packages/api/lib/auth.d.ts",
  );
  assert.equal(
    output.sha256,
    createHash("sha256")
      .update(fs.readFileSync(path.join(root, output.path)))
      .digest("hex"),
  );
  files["packages/api/src/auth.ts"] =
    "export interface AuthResponse {subjectId:string}";
  write();
  run = native();
  assert.equal(run.status, 2, run.stdout + run.stderr);
  assert.match(run.stdout, /TS2339/);
  state = analyze(files);
  assert.deepEqual(state.limitations, []);
  assert.ok(state.diagnostics.some((d) => d.code === 2339));
});

test("dropping a referenced consumer cannot establish coverage or delete its contracts", () => {
  const inputs = snapshots(false);
  inputs.base["packages/app/src/client.ts"] = caller;
  inputs.left["tsconfig.json"] = json({
    files: [],
    references: [{ path: "./packages/api" }],
  });
  inputs.candidate["tsconfig.json"] = inputs.left["tsconfig.json"];
  const report = compare(inputs);
  assert.equal(report.classification, "UNKNOWN");
  assert.deepEqual(report.states.candidate.diagnostics, []);
  assert.ok(
    report.limitations.some(
      (l) => l.includes("omits previously analyzed") && l.includes("client.ts"),
    ),
  );
  assert.ok(
    report.changes.some(
      (c) => c.path === "packages/app/src/client.ts" && c.scope_changed,
    ),
  );
});

test("invalid reference graphs, unsupported settings and escaping outputs fail closed", () => {
  const cases = [];
  let files = fixture();
  files["tsconfig.json"] = json({
    files: [],
    references: [{ path: "./missing" }],
  });
  cases.push(files);
  files = fixture();
  files["tsconfig.json"] = json({
    files: [],
    references: [{ path: "../../outside" }],
  });
  cases.push(files);
  files = fixture();
  files["packages/api/tsconfig.json"] = json({
    compilerOptions,
    include: ["src/**/*.ts"],
    references: [{ path: "../app" }],
  });
  cases.push(files);
  for (const option of [
    { outFile: "all.js" },
    { outDir: "../../../outside" },
    { noEmit: true },
    { noCheck: true },
    { types: ["missing"] },
    { plugins: [{ name: "never-execute" }] },
  ]) {
    files = fixture();
    files["packages/api/tsconfig.json"] = json({
      compilerOptions: { ...compilerOptions, ...option },
      include: ["src/**/*.ts"],
    });
    cases.push(files);
  }
  files = fixture();
  files["packages/api/tsconfig.json"] = "{malformed";
  cases.push(files);
  files = fixture();
  delete files["packages/app/src/client.ts"];
  files["packages/app/src/auth.ts"] = "export const value=1;";
  for (const name of ["api", "app"])
    files[`packages/${name}/tsconfig.json`] = json({
      compilerOptions: { ...compilerOptions, outDir: "../shared" },
      include: ["src/**/*.ts"],
      ...(name === "app" ? { references: [{ path: "../api" }] } : {}),
    });
  cases.push(files);
  files = fixture();
  files["packages/api/tsconfig.json"] = json({
    extends: "@tsconfig/node22/tsconfig.json",
    compilerOptions,
    include: ["src/**/*.ts"],
  });
  cases.push(files);
  files = fixture();
  files["tsconfig.json"] = json({
    files: [],
    references: Array.from({ length: 33 }, (_, i) => ({ path: `./p${i}` })),
  });
  for (let i = 0; i < 33; i++) {
    files[`p${i}/tsconfig.json`] = json({
      compilerOptions: { ...compilerOptions, rootDir: ".", outDir: "lib" },
      files: ["a.ts"],
    });
    files[`p${i}/a.ts`] = "export {};";
  }
  cases.push(files);
  for (const snapshot of cases) {
    const state = analyze(snapshot);
    assert.ok(state.limitations.length, JSON.stringify(snapshot));
  }
});

test("unavailable reference and output paths never read or write a host project", (t) => {
  const root = fs.mkdtempSync(
    path.join(os.tmpdir(), "atlas-reference-private-"),
  );
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const secretConfig = path.join(root, "tsconfig.json");
  fs.writeFileSync(secretConfig, json({ files: ["host-private-sentinel.ts"] }));
  let files = fixture();
  files["tsconfig.json"] = json({
    files: [],
    references: [{ path: secretConfig }],
  });
  let state = analyze(files);
  assert.ok(state.limitations.length);
  assert.ok(!JSON.stringify(state).includes("host-private-sentinel"));
  files = fixture();
  files["packages/api/tsconfig.json"] = json({
    compilerOptions: { ...compilerOptions, outDir: root },
    include: ["src/**/*.ts"],
  });
  state = analyze(files);
  assert.ok(state.limitations.length);
  assert.deepEqual(fs.readdirSync(root), ["tsconfig.json"]);
});

test("oversized generated declarations are UNKNOWN with bounded retained output", () => {
  const files = fixture();
  files["packages/api/src/auth.ts"] =
    `export type AuthResponse='${"x".repeat(1024 * 1024)}';`;
  const state = analyze(files);
  assert.ok(
    state.limitations.some((l) => l.includes("Declaration output exceeds")),
  );
  assert.ok(
    !state.configuration.generated_declarations.some((d) =>
      d.path.endsWith("auth.d.ts"),
    ),
  );
});

test("ambiguous overload lineage is explicit uncertainty instead of a fabricated source edge", () => {
  const files = fixture();
  files["packages/api/src/auth.ts"] =
    "export function AuthResponse(a:string):string; export function AuthResponse(a:number):number; export function AuthResponse(a:unknown){return a;}";
  files["packages/api/src/index.ts"] = "export {AuthResponse} from './auth';";
  files["packages/app/src/client.ts"] =
    "import {AuthResponse} from '../../api/src/index'; export const value=AuthResponse('x');";
  const state = analyze(files);
  assert.deepEqual(state.diagnostics, []);
  assert.ok(
    state.limitations.some((l) => l.includes("cannot be uniquely mapped")),
  );
  assert.ok(
    !state.dependencies.some(
      (d) =>
        d.from.path === "packages/app/src/client.ts" &&
        d.to.name === "AuthResponse",
    ),
  );
});

test("reference tracing stays on the JSON channel and baseline failure limits attribution", () => {
  const inputs = snapshots(false);
  for (const files of Object.values(inputs))
    files["packages/api/src/auth.ts"] += "\nexport const invalid:string=1;";
  const report = compare(inputs);
  assert.equal(report.classification, "UNKNOWN");
  assert.ok(
    report.limitations.some((l) => l.includes("Baseline or individual branch")),
  );
  const files = fixture();
  files["packages/app/src/client.ts"] = caller;
  files["packages/app/tsconfig.json"] = json({
    compilerOptions: { ...compilerOptions, traceResolution: true },
    include: ["src/**/*.ts"],
    references: [{ path: "../api" }],
  });
  const run = spawnSync(
    process.execPath,
    [fileURLToPath(new URL("./worker.mjs", import.meta.url))],
    {
      input: json({ base: files, left: files, right: files, candidate: files }),
      encoding: "utf8",
      timeout: 30000,
    },
  );
  assert.equal(run.status, 0, run.stderr);
  assert.equal(JSON.parse(run.stdout).classification, "NO_DETECTED_CONFLICT");
});

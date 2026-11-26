import { test } from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { analyze, compare } from "./worker.mjs";

const compilerOptions = { strict: true, target: "es2022", module: "nodenext" };
const config = (x) => JSON.stringify(x);
const auth = "export interface AuthResponse { userId: string }";
const consumer =
  "import type {AuthResponse} from '@app/auth'; export const get=(r:AuthResponse)=>r.userId;";
const project = {
  "tsconfig.json": config({
    extends: "./configs/base",
    exclude: ["src/ignored/**"],
  }),
  "configs/base.json": config({
    compilerOptions: { ...compilerOptions, paths: { "@app/*": ["../src/*"] } },
    include: ["../src/**/*.ts"],
  }),
  "src/auth.ts": auth,
  "src/consumer.ts": "export {};",
  "src/ignored/bad.ts": "const bad: string=1;",
  "other/not-in-project.ts": "const bad: string=1;",
};
test("local inheritance and aliases expose a Git-clean contract break; compatible control passes", () => {
  const left = {
      ...project,
      "src/auth.ts": "export interface AuthResponse { subjectId: string }",
    },
    right = { ...project, "src/consumer.ts": consumer };
  const broken = compare({
    base: project,
    left,
    right,
    candidate: { ...right, "src/auth.ts": left["src/auth.ts"] },
  });
  assert.equal(broken.classification, "CONTRACT_BREAK");
  assert.deepEqual(broken.states.left.diagnostics, []);
  assert.deepEqual(broken.states.right.diagnostics, []);
  assert.ok(
    broken.introduced.some(
      (d) => d.path === "src/consumer.ts" && d.message.includes("userId"),
    ),
  );
  assert.ok(
    broken.changes[0].consumers.some((d) => d.from.path === "src/consumer.ts"),
  );
  const compatible = {
    ...left,
    "src/auth.ts":
      "export interface AuthResponse { userId:string; subjectId?:string }",
  };
  assert.equal(
    compare({
      base: project,
      left: compatible,
      right,
      candidate: { ...right, "src/auth.ts": compatible["src/auth.ts"] },
    }).classification,
    "NO_DETECTED_CONFLICT",
  );
});
test("file selection and inherited relative paths agree with the pinned compiler on disk", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "atlas-config-parity-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [p, text] of Object.entries(project)) {
    const full = path.join(root, p);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, text);
  }
  const diagnostics = [];
  const native = ts.getParsedCommandLineOfConfigFile(
    path.join(root, "tsconfig.json"),
    undefined,
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: (d) => diagnostics.push(d),
    },
  );
  assert.deepEqual(diagnostics, []);
  assert.deepEqual(native.errors, []);
  const state = analyze(project);
  assert.deepEqual(state.limitations, []);
  assert.deepEqual(state.diagnostics, []);
  assert.deepEqual(
    state.configuration.root_files,
    native.fileNames
      .map((p) => path.relative(root, p).replaceAll("\\", "/"))
      .sort(),
  );
  assert.deepEqual(
    state.configuration.config_files.map((c) => c.path),
    ["configs/base.json", "tsconfig.json"],
  );
  assert.ok(
    state.configuration.unselected_typescript_files.includes(
      "other/not-in-project.ts",
    ),
  );
  assert.equal(
    state.configuration.config_files.every((c) =>
      /^[a-f0-9]{64}$/.test(c.sha256),
    ),
    true,
  );
});
test("files/include override inheritance; excluded files still typecheck when imported", () => {
  const files = {
    ...project,
    "tsconfig.json": config({
      extends: "./configs/base.json",
      files: ["src/entry.ts"],
      include: [],
      exclude: ["src/ignored"],
    }),
    "src/entry.ts": "import './ignored/bad'; export {};",
  };
  const state = analyze(files);
  assert.deepEqual(state.configuration.root_files, ["src/entry.ts"]);
  assert.ok(state.configuration.program_files.includes("src/ignored/bad.ts"));
  assert.ok(
    state.diagnostics.some(
      (d) => d.path === "src/ignored/bad.ts" && d.code === 2322,
    ),
  );
});
test("multiple local bases use rightmost settings and child overrides", () => {
  const files = {
    "a.json": config({
      compilerOptions: { ...compilerOptions, noImplicitAny: true },
      files: ["a.ts"],
    }),
    "b.json": config({
      compilerOptions: { noImplicitAny: false },
      files: ["b.ts"],
    }),
    "tsconfig.json": config({
      extends: ["./a.json", "./b.json"],
      compilerOptions: { noUnusedLocals: false },
    }),
    "a.ts": "export const a: string=1;",
    "b.ts": "export function f(value){return value;}",
  };
  const state = analyze(files);
  assert.deepEqual(state.limitations, []);
  assert.deepEqual(state.diagnostics, []);
  assert.deepEqual(state.configuration.root_files, ["b.ts"]);
});
test("empty, malformed, missing, cyclic and external configurations cannot claim compatibility", () => {
  const cases = [
    { "tsconfig.json": "{broken" },
    { "tsconfig.json": config({ extends: "./missing.json", compilerOptions }) },
    {
      "tsconfig.json": config({ extends: "./a.json" }),
      "a.json": config({ extends: "./tsconfig.json" }),
    },
    {
      "tsconfig.json": config({
        extends: "../../outside.json",
        compilerOptions,
      }),
    },
    {
      "tsconfig.json": config({
        extends: "@tsconfig/node22/tsconfig.json",
        compilerOptions,
      }),
    },
    { "tsconfig.json": config({ files: [], compilerOptions }) },
    {
      "tsconfig.json": config({
        include: ["missing/**/*.ts"],
        compilerOptions,
      }),
    },
    {
      "tsconfig.json": config({
        compilerOptions: { ...compilerOptions, noCheck: true },
      }),
    },
    {
      "tsconfig.json": config({
        compilerOptions: { ...compilerOptions, noResolve: true },
      }),
    },
    {
      "tsconfig.json": config({
        compilerOptions,
        include: ["src/**/*", "../../outside/**/*.ts"],
      }),
    },
    {
      "tsconfig.json": config({
        compilerOptions,
        references: [{ path: "./other" }],
      }),
    },
    {
      "tsconfig.json": config({ extends: "./settings.json" }),
      "settings.json": config({
        compilerOptions: {
          ...compilerOptions,
          types: ["node"],
          plugins: [{ name: "never-execute" }],
        },
      }),
    },
  ];
  for (const extra of cases) {
    const files = { "src/a.ts": "export const a=1;", ...extra };
    const state = compare({
      base: files,
      left: files,
      right: files,
      candidate: files,
    });
    assert.equal(state.classification, "UNKNOWN", JSON.stringify(extra));
    assert.ok(state.limitations.length);
  }
});
test("config resolution never reads host configuration or executes JavaScript", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "atlas-host-config-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const privateConfig = path.join(root, "private.json");
  fs.writeFileSync(
    privateConfig,
    config({ compilerOptions, files: ["host-secret.ts"] }),
  );
  const files = {
    "a.ts": "export const a=1;",
    "tsconfig.json": config({ extends: privateConfig }),
  };
  const state = analyze(files);
  assert.ok(state.limitations.length);
  assert.ok(!JSON.stringify(state).includes("host-secret"));
  const marker = path.join(root, "executed");
  const bad = {
    "a.ts": "export const a=1;",
    "tsconfig.json": config({ extends: "./evil.js" }),
    "evil.js": `require('node:fs').writeFileSync(${JSON.stringify(marker)},'bad');`,
  };
  assert.ok(analyze(bad).limitations.length);
  assert.equal(fs.existsSync(marker), false);
});
test("configuration budgets fail closed and fingerprints change with configuration", () => {
  const huge = {
    ...project,
    "tsconfig.json": " ".repeat(65537) + config({ compilerOptions }),
  };
  assert.ok(analyze(huge).limitations.some((l) => l.includes("64 KiB")));
  const chain = {
    "a.ts": "export const a=1;",
    "tsconfig.json": config({ extends: "./c0.json" }),
  };
  for (let i = 0; i < 66; i++)
    chain[`c${i}.json`] = config({ extends: `./c${i + 1}.json` });
  assert.ok(analyze(chain).limitations.some((l) => l.includes("64 files")));
  const first = analyze(project).configuration;
  const changed = analyze({
    ...project,
    "tsconfig.json": "// changed\n" + project["tsconfig.json"],
  }).configuration;
  assert.notEqual(first.fingerprint, changed.fingerprint);
  assert.deepEqual(first.root_files, changed.root_files);
});
test("traceResolution remains machine-readable JSON over the worker channel", () => {
  const files = {
    ...project,
    "src/consumer.ts": consumer,
    "tsconfig.json": config({
      extends: "./configs/base.json",
      compilerOptions: { traceResolution: true },
      exclude: ["src/ignored"],
    }),
  };
  const snapshots = {
    base: files,
    left: files,
    right: files,
    candidate: files,
  };
  const r = spawnSync(
    process.execPath,
    [fileURLToPath(new URL("./worker.mjs", import.meta.url))],
    { input: JSON.stringify(snapshots), encoding: "utf8", timeout: 30000 },
  );
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).classification, "NO_DETECTED_CONFLICT");
});

test("dropping previously analyzed source is UNKNOWN, not evidence of contract deletion", () => {
  const base = {
    "auth.ts": auth,
    "consumer.ts": "export {};",
    "tsconfig.json": config({ compilerOptions, include: ["*.ts"] }),
  };
  const left = {
    ...base,
    "auth.ts": "export interface AuthResponse { subjectId:string }",
    "tsconfig.json": config({
      compilerOptions,
      files: ["auth.ts"],
      include: [],
    }),
  };
  const right = {
    ...base,
    "consumer.ts":
      "import type {AuthResponse} from './auth'; export const get=(r:AuthResponse)=>r.userId;",
  };
  const candidate = {
    ...right,
    "auth.ts": left["auth.ts"],
    "tsconfig.json": left["tsconfig.json"],
  };
  const report = compare({ base, left, right, candidate });
  assert.equal(report.classification, "UNKNOWN");
  assert.deepEqual(report.states.left.diagnostics, []);
  assert.deepEqual(report.states.right.diagnostics, []);
  assert.deepEqual(report.states.candidate.diagnostics, []);
  assert.ok(
    report.limitations.some(
      (l) =>
        l.includes("omits previously analyzed") && l.includes("consumer.ts"),
    ),
  );
  const narrowed = {
    ...base,
    "tsconfig.json": config({
      compilerOptions,
      files: ["consumer.ts"],
      include: [],
    }),
  };
  const scopes = compare({
    base,
    left: narrowed,
    right: base,
    candidate: narrowed,
  });
  assert.equal(scopes.classification, "UNKNOWN");
  assert.ok(
    scopes.changes.some(
      (c) => c.name === "AuthResponse" && c.scope_changed === true,
    ),
  );
});

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { analyze, compare } from "./worker.mjs";

const json = JSON.stringify;
const options = { strict: true, target: "es2022", module: "nodenext" };
const configRoot = "node_modules/@atlas-fixture/config";
const contractRoot = "node_modules/@atlas-fixture/contracts";
const globalRoot = "node_modules/@types/atlas-fixture-globals";
const initial =
  "import type {AuthResponse} from '@atlas-fixture/contracts'; export type Contract=AuthResponse; export const profile=ATLAS_FIXTURE_PROFILE;";
const fixture = () => ({
  "tsconfig.json": json({
    extends: "@atlas-fixture/config",
    compilerOptions: { types: ["atlas-fixture-globals"] },
    include: ["src/**/*.ts"],
  }),
  "src/client.ts": initial,
  "src/anchor.ts": "export const anchor=1;",
  [configRoot + "/package.json"]: json({
    name: "@atlas-fixture/config",
    version: "1.0.0",
    tsconfig: "strict.json",
  }),
  [configRoot + "/strict.json"]: json({ compilerOptions: options }),
  [contractRoot + "/package.json"]: json({
    name: "@atlas-fixture/contracts",
    version: "1.0.0",
    types: "index.d.ts",
  }),
  [contractRoot + "/index.d.ts"]:
    "export interface AuthResponse {userId:string}",
  [globalRoot + "/package.json"]: json({
    name: "@types/atlas-fixture-globals",
    version: "1.0.0",
    types: "index.d.ts",
  }),
  [globalRoot + "/index.d.ts"]:
    "declare const ATLAS_FIXTURE_PROFILE:'offline';",
});
const inputs = (compatible) => {
  const base = fixture(),
    left = {
      ...base,
      [contractRoot + "/index.d.ts"]: compatible
        ? "export interface AuthResponse {userId:string;subjectId?:string}"
        : "export interface AuthResponse {subjectId:string}",
      [contractRoot + "/package.json"]: json({
        name: "@atlas-fixture/contracts",
        version: compatible ? "1.1.0" : "2.0.0",
        types: "index.d.ts",
      }),
    };
  const right = {
    ...base,
    "src/client.ts": initial + " export const get=(r:AuthResponse)=>r.userId;",
  };
  return {
    base,
    left,
    right,
    candidate: {
      ...right,
      [contractRoot + "/index.d.ts"]: left[contractRoot + "/index.d.ts"],
      [contractRoot + "/package.json"]: left[contractRoot + "/package.json"],
    },
  };
};

test("snapshot config/type packages expose a Git-clean conflict and compatible control with versioned evidence", () => {
  const report = compare(inputs(false));
  assert.equal(report.classification, "CONTRACT_BREAK");
  for (const side of ["base", "left", "right"])
    assert.deepEqual(report.states[side].diagnostics, []);
  assert.ok(
    report.introduced.some(
      (d) => d.path === "src/client.ts" && d.code === 2339,
    ),
  );
  const contract = report.changes.find(
    (c) => c.path === contractRoot + "/index.d.ts" && c.name === "AuthResponse",
  );
  assert.ok(contract.consumers.some((d) => d.from.path === "src/client.ts"));
  const context = report.states.candidate.configuration.dependency_context;
  assert.equal(context.source, "git-snapshot");
  assert.equal(context.packages.length, 3);
  assert.equal(
    context.packages.find((p) => p.root === contractRoot).version,
    "2.0.0",
  );
  for (const pkg of context.packages) {
    assert.match(pkg.content_fingerprint, /^[a-f0-9]{64}$/);
    assert.ok(pkg.used_files.every((f) => /^[a-f0-9]{64}$/.test(f.sha256)));
  }
  assert.equal(compare(inputs(true)).classification, "NO_DETECTED_CONFLICT");
});

test("dependency fingerprints change for changed bytes even when the declared version is unchanged", () => {
  const files = fixture(),
    state = analyze(files),
    changed = {
      ...files,
      [contractRoot + "/index.d.ts"]:
        "export interface AuthResponse {userId:number}",
    };
  const after = analyze(changed);
  assert.deepEqual(after.limitations, []);
  assert.notEqual(
    state.configuration.dependency_context.fingerprint,
    after.configuration.dependency_context.fingerprint,
  );
  const versionOnly = analyze({
    ...files,
    [contractRoot + "/package.json"]: json({
      name: "@atlas-fixture/contracts",
      version: "1.0.1",
      types: "index.d.ts",
    }),
  });
  assert.notEqual(
    state.configuration.dependency_context.fingerprint,
    versionOnly.configuration.dependency_context.fingerprint,
  );
  assert.deepEqual(versionOnly.diagnostics, []);
});

test("package inheritance, ambient type roots and module exports agree with native pinned tsc", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "atlas package Å-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const files = fixture();
  files["tsconfig.json"] = json({
    extends: "@atlas-fixture/config/strict.json",
    compilerOptions: { types: ["custom"], typeRoots: ["./vendor/types"] },
    include: ["src/**/*.ts"],
  });
  files["vendor/types/custom/index.d.ts"] =
    "declare const ATLAS_FIXTURE_PROFILE:'offline';";
  files[contractRoot + "/package.json"] = json({
    name: "@atlas-fixture/contracts",
    version: "1.0.0",
    exports: { ".": { types: "./index.d.ts" } },
  });
  for (const [p, text] of Object.entries(files)) {
    const name = path.join(root, p);
    fs.mkdirSync(path.dirname(name), { recursive: true });
    fs.writeFileSync(name, text);
  }
  const tsc = createRequire(import.meta.url).resolve("typescript/bin/tsc");
  const run = spawnSync(
    process.execPath,
    [tsc, "--project", "tsconfig.json", "--noEmit", "--pretty", "false"],
    { cwd: root, encoding: "utf8", timeout: 30000 },
  );
  assert.equal(run.status, 0, run.stdout + run.stderr);
  const state = analyze(files);
  assert.deepEqual(state.limitations, []);
  assert.deepEqual(state.diagnostics, []);
  const fact = state.configuration.dependency_context.local_declarations.find(
    (f) => f.path === "vendor/types/custom/index.d.ts",
  );
  assert.equal(
    fact.sha256,
    createHash("sha256").update(files[fact.path]).digest("hex"),
  );
});

test("untracked host dependencies, JS config payloads and escaping selections cannot supply evidence", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "atlas package private-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const marker = path.join(root, "executed"),
    secret = path.join(root, "private.json");
  fs.writeFileSync(
    secret,
    json({ compilerOptions: options, files: ["host-private-sentinel.ts"] }),
  );
  const files = fixture();
  delete files[configRoot + "/strict.json"];
  files[configRoot + "/package.json"] = json({
    name: "@atlas-fixture/config",
    version: "1.0.0",
    tsconfig: secret,
  });
  let state = analyze(files);
  assert.ok(state.limitations.length);
  assert.ok(!JSON.stringify(state).includes("host-private-sentinel"));
  files[configRoot + "/package.json"] = json({
    name: "@atlas-fixture/config",
    version: "1.0.0",
    tsconfig: "evil.js",
  });
  files[configRoot + "/evil.js"] =
    `require('node:fs').writeFileSync(${json(marker)},'bad');`;
  state = analyze(files);
  assert.ok(state.limitations.length);
  assert.equal(fs.existsSync(marker), false);
  const missing = fixture();
  delete missing[globalRoot + "/index.d.ts"];
  state = analyze(missing);
  assert.ok(state.limitations.some((l) => l.includes("Missing modules")));
  const escaped = fixture();
  escaped["tsconfig.json"] = json({
    compilerOptions: { ...options, types: ["custom"], typeRoots: [root] },
    files: ["src/anchor.ts"],
  });
  state = analyze(escaped);
  assert.ok(
    state.limitations.some((l) => l.includes("outside the Git snapshot")),
  );
  // This worker's actual host has installed dependencies; missing snapshot modules
  // must still be UNKNOWN rather than resolving the host's TypeScript package.
  state = analyze({
    "a.ts": "import ts from 'typescript';export const version=ts.version;",
  });
  assert.ok(state.limitations.some((l) => l.includes("Missing modules")));
});

test("missing/invalid package identity and manifest/context budget exhaustion are explicit unknowns", () => {
  const cases = [];
  for (const metadata of [
    null,
    { name: "@atlas-fixture/contracts" },
    { name: "bad\nname", version: "1.0.0" },
    { name: "@atlas-fixture/contracts", version: "not-a-version" },
  ]) {
    const files = fixture();
    if (metadata === null) delete files[contractRoot + "/package.json"];
    else files[contractRoot + "/package.json"] = json(metadata);
    cases.push(files);
  }
  let files = fixture();
  files[contractRoot + "/package.json"] =
    " ".repeat(65537) + files[contractRoot + "/package.json"];
  cases.push(files);
  files = fixture();
  files[contractRoot + "/large.d.ts"] = "//" + "x".repeat(8 * 1024 * 1024);
  cases.push(files);
  files = fixture();
  for (let i = 0; i < 4097; i++)
    files[contractRoot + `/unused-${i}.d.ts`] = "export {};";
  cases.push(files);
  files = fixture();
  files["src/anchor.ts"] = Array.from(
    { length: 33 },
    (_, i) => `import type {T as T${i}} from 'p${i}'; export type A${i}=T${i};`,
  ).join("\n");
  for (let i = 0; i < 33; i++) {
    files[`node_modules/p${i}/package.json`] = json({
      name: `p${i}`,
      version: "1.0.0",
      types: "index.d.ts",
    });
    files[`node_modules/p${i}/index.d.ts`] = "export interface T {id:string}";
  }
  cases.push(files);
  for (const snapshot of cases) {
    const state = analyze(snapshot);
    assert.ok(state.limitations.length);
  }
});

test("same package name/version with differing declarations is UNKNOWN; identical copies remain usable", () => {
  const files = fixture(),
    nested = "node_modules/client/node_modules/@atlas-fixture/contracts";
  files["node_modules/client/package.json"] = json({
    name: "client",
    version: "1.0.0",
    types: "index.d.ts",
  });
  files["node_modules/client/index.d.ts"] =
    "import type {AuthResponse} from '@atlas-fixture/contracts'; export interface Client {auth:AuthResponse}";
  files[nested + "/package.json"] = files[contractRoot + "/package.json"];
  files[nested + "/index.d.ts"] = files[contractRoot + "/index.d.ts"];
  files["src/client.ts"] =
    initial + " import type {Client} from 'client'; export type Both=Client;";
  let state = analyze(files);
  assert.deepEqual(state.limitations, []);
  assert.deepEqual(state.diagnostics, []);
  files[nested + "/index.d.ts"] =
    "export interface AuthResponse {userId:number}";
  state = analyze(files);
  assert.ok(
    state.limitations.some((l) =>
      l.includes("Conflicting snapshot package contents"),
    ),
  );
});

test("explicit wildcard ambient types stay snapshot-only and manifest-only stubs do not invent packages", () => {
  const files = fixture();
  files["tsconfig.json"] = json({
    extends: "@atlas-fixture/config",
    compilerOptions: { types: ["*"] },
    include: ["src/**/*.ts"],
  });
  files["node_modules/@types/stub/package.json"] = json({
    name: "@types/stub",
    version: "1.0.0",
    typings: null,
  });
  const state = analyze(files);
  assert.deepEqual(state.limitations, []);
  assert.deepEqual(state.diagnostics, []);
  assert.ok(
    !state.configuration.dependency_context.packages.some(
      (p) => p.name === "@types/stub",
    ),
  );
  const untyped = fixture();
  untyped["node_modules/no-types/package.json"] = json({
    name: "no-types",
    version: "1.0.0",
    main: "index.js",
  });
  untyped["node_modules/no-types/index.js"] = "exports.value=1;";
  untyped["src/anchor.ts"] = "import {value} from 'no-types';export {value};";
  untyped["tsconfig.json"] = json({
    compilerOptions: { ...options, strict: false },
    include: ["src/**/*.ts"],
  });
  assert.ok(analyze(untyped).limitations.length);
});

test("referenced projects resolve snapshot packages with per-project provenance", () => {
  const files = fixture();
  files["tsconfig.json"] = json({ files: [], references: [{ path: "./app" }] });
  files["app/tsconfig.json"] = json({
    extends: "@atlas-fixture/config",
    compilerOptions: {
      composite: true,
      rootDir: "src",
      outDir: "lib",
      types: ["atlas-fixture-globals"],
    },
    include: ["src/**/*.ts"],
  });
  files["app/src/client.ts"] = files["src/client.ts"];
  delete files["src/client.ts"];
  delete files["src/anchor.ts"];
  const state = analyze(files);
  assert.deepEqual(state.limitations, []);
  assert.deepEqual(state.diagnostics, []);
  assert.equal(state.configuration.dependency_context.packages.length, 3);
  assert.ok(
    state.configuration.generated_declarations.some(
      (d) => d.path === "app/lib/client.d.ts",
    ),
  );
});

test("a typed subpath cannot conceal an untyped import from the same package", () => {
  const files = {
    "tsconfig.json": json({
      compilerOptions: { ...options, strict: false },
      files: ["a.ts"],
    }),
    "a.ts":
      "import {value} from 'mixed'; import type {Typed} from 'mixed/typed'; export const out=value; export type X=Typed;",
    "node_modules/mixed/package.json": json({
      name: "mixed",
      version: "1.0.0",
      main: "index.js",
    }),
    "node_modules/mixed/index.js": "exports.value=1;",
    "node_modules/mixed/typed.d.ts": "export interface Typed {id:string}",
  };
  const state = analyze(files);
  assert.deepEqual(state.diagnostics, []);
  assert.ok(
    state.limitations.some((l) => l.includes("untyped module binding")),
  );
  assert.equal(
    compare({ base: files, left: files, right: files, candidate: files })
      .classification,
    "UNKNOWN",
  );
});

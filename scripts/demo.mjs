import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { demoSummary } from "./demo-summary.mjs";
const root = path.resolve(import.meta.dirname, "..");
const binary = path.join(
  root,
  "bin",
  process.platform === "win32" ? "atlas.exe" : "atlas",
);
const options = process.argv.slice(2);
const asText = options.includes("--text");
const configured = options.includes("--project-config");
const referenced = options.includes("--project-references");
const imported = options.includes("--imported-packages");
const packaged = imported || options.includes("--snapshot-packages");
const packageRoot = imported ? "vendor/atlas-deps/fixture/snapshot/node_modules/" : "node_modules/";
assert.ok(
  options.filter((a) => a !== "--text").length <= 1 &&
    new Set(options).size === options.length &&
    options.every((a) =>
      [
        "--text",
        "--project-config",
        "--project-references",
        "--snapshot-packages",
        "--imported-packages",
      ].includes(a),
    ),
  "usage: node scripts/demo.mjs [--text] [--project-config | --project-references | --snapshot-packages | --imported-packages]",
);
const authFile = packaged
    ? packageRoot + "@atlas-fixture/contracts/index.d.ts"
    : referenced
      ? "packages/api/src/auth.ts"
      : configured
        ? "src/auth.ts"
        : "auth.ts",
  consumerFile = packaged
    ? "src/client.ts"
    : referenced
      ? "packages/app/src/client.ts"
      : configured
        ? "src/consumer.ts"
        : "consumer.ts";
const env = {
  ...process.env,
  ATLAS_ANALYZER: path.join(root, "analyzers/typescript/worker.mjs"),
  GIT_CONFIG_GLOBAL: process.platform === "win32" ? "NUL" : os.devNull,
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_AUTHOR_NAME: "ATLAS Fixture",
  GIT_AUTHOR_EMAIL: "fixture@atlas.invalid",
  GIT_COMMITTER_NAME: "ATLAS Fixture",
  GIT_COMMITTER_EMAIL: "fixture@atlas.invalid",
};
function run(cmd, args, cwd, expected = 0) {
  const r = spawnSync(cmd, args, {
    cwd,
    env,
    encoding: "utf8",
    timeout: 180000,
  });
  assert.equal(
    r.status,
    expected,
    `${cmd} ${args.join(" ")}\n${r.stdout}\n${r.stderr}`,
  );
  return r.stdout.trim();
}
const image = process.env.ATLAS_TEST_IMAGE;
const evidence = [];
for (const compatible of [false, true]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "atlas-demo-"));
  const git = (...args) => run("git", args, dir);
  const write = (p, s) => {
    fs.mkdirSync(path.dirname(path.join(dir, p)), { recursive: true });
    fs.writeFileSync(path.join(dir, p), s);
  };
  git("init", "-b", "main");
  write(imported ? "node_modules/@atlas-fixture/contracts/index.d.ts" : authFile, "export interface AuthResponse { userId: string }\n");
  write(consumerFile, "export {};\n");
  if (configured) {
    write(
      "tsconfig.json",
      JSON.stringify({
        extends: "./configs/base.json",
        exclude: ["src/ignored/**"],
      }),
    );
    write(
      "configs/base.json",
      JSON.stringify({
        compilerOptions: {
          strict: true,
          target: "es2022",
          module: "nodenext",
          paths: { "@app/*": ["../src/*"] },
        },
        include: ["../src/**/*.ts"],
      }),
    );
    write("src/ignored/invalid.ts", "const ignored: string=123;\n");
    write("other/unselected.ts", "const unselected: string=123;\n");
  }
  if (referenced) {
    write(
      "tsconfig.json",
      JSON.stringify({ files: [], references: [{ path: "./packages/app" }] }),
    );
    write(
      "configs/base.json",
      JSON.stringify({
        compilerOptions: {
          strict: true,
          target: "es2022",
          module: "nodenext",
          composite: true,
        },
      }),
    );
    for (const name of ["api", "app"])
      write(
        `packages/${name}/tsconfig.json`,
        JSON.stringify({
          extends: "../../configs/base.json",
          compilerOptions: { rootDir: "src", outDir: "lib" },
          include: ["src/**/*.ts"],
          ...(name === "app" ? { references: [{ path: "../api" }] } : {}),
        }),
      );
    write("other/unselected.ts", "const unselected:string=123;\n");
  }
  if (packaged) {
    write(
      "tsconfig.json",
      JSON.stringify({
        extends: imported ? "./" + packageRoot + "@atlas-fixture/config/strict.json" : "@atlas-fixture/config",
        compilerOptions: {
          types: ["atlas-fixture-globals"],
          ...(imported ? {
            typeRoots: ["./" + packageRoot + "@types"],
            paths: { "@atlas-fixture/contracts": ["./" + packageRoot + "@atlas-fixture/contracts"] },
          } : {}),
        },
        include: ["src/**/*.ts"],
      }),
    );
    write(
      "node_modules/@atlas-fixture/config/package.json",
      JSON.stringify({
        name: "@atlas-fixture/config",
        version: "1.0.0",
        tsconfig: "strict.json",
        license: "Apache-2.0",
      }),
    );
    write(
      "node_modules/@atlas-fixture/config/strict.json",
      JSON.stringify({
        compilerOptions: { strict: true, target: "es2022", module: "nodenext" },
      }),
    );
    write(
      "node_modules/@atlas-fixture/contracts/package.json",
      JSON.stringify({
        name: "@atlas-fixture/contracts",
        version: "1.0.0",
        types: "index.d.ts",
        license: "Apache-2.0",
      }),
    );
    write(
      "node_modules/@types/atlas-fixture-globals/package.json",
      JSON.stringify({
        name: "@types/atlas-fixture-globals",
        version: "1.0.0",
        types: "index.d.ts",
        license: "Apache-2.0",
      }),
    );
    write(
      "node_modules/@types/atlas-fixture-globals/index.d.ts",
      "declare const ATLAS_FIXTURE_PROFILE:'offline';",
    );
    for (const name of [
      "@atlas-fixture/config",
      "@atlas-fixture/contracts",
      "@types/atlas-fixture-globals",
    ])
      write(
        `node_modules/${name}/LICENSE`,
        fs.readFileSync(path.join(root, "LICENSE"), "utf8"),
      );
    write("src/anchor.ts", "export const anchor=1;");
    write(
      consumerFile,
      "import type {AuthResponse} from '@atlas-fixture/contracts'; export type Contract=AuthResponse; export const profile=ATLAS_FIXTURE_PROFILE;",
    );
  }
  let importReport;
  if (imported) {
    // Exercise a real ignored local install, not an analyzer-only overlay.
    write(".gitignore", "node_modules/\nimport-plan.json\n");
    write("node_modules/@atlas-fixture/contracts/index.d.ts", "export interface AuthResponse { userId: string }\n");
    write("node_modules/@atlas-fixture/contracts/.env", "PRIVATE_FIXTURE_SENTINEL");
    write("node_modules/@atlas-fixture/contracts/index.js", "throw Error('must not execute');");
    const plan = {
      schema_version: "1", source_root: "node_modules", destination: "vendor/atlas-deps/fixture",
      packages: [
        { name: "@atlas-fixture/config", configs: ["strict.json"] },
        { name: "@atlas-fixture/contracts", declarations: ["index.d.ts"] },
        { name: "@types/atlas-fixture-globals", declarations: ["index.d.ts"] },
      ],
    };
    write("import-plan.json", JSON.stringify(plan));
    const args = ["--repo", dir, "deps", "import", "import-plan.json"];
    const preview = JSON.parse(run(binary, args, root));
    assert.equal(preview.applied, false);
    assert.equal(fs.existsSync(path.join(dir, plan.destination)), false);
    const notice = fs.readFileSync(path.join(dir, "node_modules/@atlas-fixture/contracts/LICENSE"), "utf8");
    write("node_modules/@atlas-fixture/contracts/LICENSE", notice + "\nchanged after preview\n");
    run(binary, [...args, "--apply", "--expect", preview.bundle_sha256], root, 2);
    write("node_modules/@atlas-fixture/contracts/LICENSE", notice);
    importReport = JSON.parse(run(binary, [...args, "--apply", "--expect", preview.bundle_sha256], root));
    assert.equal(importReport.applied, true);
    run(binary, [...args, "--apply", "--expect", preview.bundle_sha256], root, 2);
    assert.equal(fs.existsSync(path.join(dir, packageRoot, "@atlas-fixture/contracts/.env")), false);
    assert.equal(fs.existsSync(path.join(dir, packageRoot, "@atlas-fixture/contracts/index.js")), false);
    // Remove the ignored installation and the initially written fixture copy.
    // All later analysis AND container checks have only the imported Git bytes.
    fs.rmSync(path.join(dir, "node_modules"), { recursive: true });
    git("add", "-f", plan.destination);
  }
  git("add", ".");
  git("commit", "-m", "base");
  git("checkout", "-b", "agent/a");
  write(
    authFile,
    compatible
      ? "export interface AuthResponse { userId: string; subjectId?: string }\n"
      : "export interface AuthResponse { subjectId: string }\n",
  );
  if (packaged)
    write(
      packageRoot + "@atlas-fixture/contracts/package.json",
      JSON.stringify({
        name: "@atlas-fixture/contracts",
        version: compatible ? "1.1.0" : "2.0.0",
        types: "index.d.ts",
        license: "Apache-2.0",
      }),
    );
  git("commit", "-am", "contract");
  git("checkout", "-b", "agent/b", "main");
  write(
    consumerFile,
    `import type {AuthResponse} from '${packaged ? "@atlas-fixture/contracts" : referenced ? "../../api/src/auth" : configured ? "@app/auth" : "./auth"}'; export const get=(r:AuthResponse)=>r.userId;${packaged ? " export type Contract=AuthResponse; export const profile=ATLAS_FIXTURE_PROFILE;" : ""}\n`,
  );
  git("add", ".");
  git("commit", "-m", "consumer");
  const before = git("rev-parse", "HEAD");
  const report = JSON.parse(
    run(
      binary,
      ["--repo", dir, "preflight", "agent/a", "agent/b"],
      root,
      compatible ? 0 : 1,
    ),
  );
  assert.equal(
    report.classification,
    compatible ? "NO_DETECTED_CONFLICT" : "CONTRACT_BREAK",
  );
  assert.equal(git("rev-parse", "HEAD"), before);
  if (packaged) {
    for (const state of Object.values(report.evidence.states)) {
      assert.deepEqual(state.limitations, []);
      assert.equal(state.configuration.dependency_context.packages.length, 3);
    }
    assert.equal(
      report.evidence.states.candidate.configuration.dependency_context.packages.find(
        (p) => p.name === "@atlas-fixture/contracts",
      ).version,
      compatible ? "1.1.0" : "2.0.0",
    );
  }
  if (configured) {
    for (const state of Object.values(report.evidence.states)) {
      assert.deepEqual(state.configuration.root_files, [
        "src/auth.ts",
        "src/consumer.ts",
      ]);
      assert.deepEqual(state.limitations, []);
    }
  }
  if (referenced) {
    for (const state of Object.values(report.evidence.states)) {
      assert.equal(state.configuration.projects.length, 3);
      assert.deepEqual(state.configuration.program_files, [
        authFile,
        consumerFile,
      ]);
      assert.deepEqual(state.limitations, []);
    }
    assert.ok(
      report.evidence.states.right.dependencies.some(
        (d) =>
          d.to.path === authFile &&
          d.from.path === consumerFile &&
          d.via?.source_mapping === "unique-declaration-name",
      ),
    );
  }
  run(binary, ["--repo", dir, "init"], root);
  const explain = (status) => {
    const result = JSON.parse(run(binary, ["--repo", dir, "config", "explain"], root, status));
    assert.equal(result.verification, "NOT_VERIFIED");
    assert.equal(result.exit_code, status);
    return result;
  };
  assert.equal(explain(2).status, "incomplete");
  let receipt;
  const individual = [];
  if (image) {
    const args = referenced
      ? ["--build", "--force", "--pretty", "false"]
      : configured || packaged
        ? ["--project", "tsconfig.json", "--noEmit"]
        : [
            "--strict",
            "--noEmit",
            "--ignoreConfig",
            "--target",
            "es2022",
            "--module",
            "nodenext",
            "auth.ts",
            "consumer.ts",
          ];
    const config = {
      version: 1,
      image,
      checks: [
        {
          name: "typecheck",
          argv: [
            "/usr/local/bin/node",
            "/opt/atlas/node_modules/typescript/bin/tsc",
            ...args,
          ],
          timeout_seconds: 60,
        },
      ],
    };
    write(".atlas/config.json", JSON.stringify(config));
    const pending = explain(3);
    assert.equal(pending.approval, "unapproved");
    assert.equal(pending.image_status, "present");
    run(
      binary,
      ["--repo", dir, "config", "approve", "--expect", pending.policy_hash, "--accept-execution"],
      root,
    );
    const ready = explain(0);
    assert.equal(ready.approval, "approved");
    assert.equal(ready.policy_hash, pending.policy_hash);
    assert.deepEqual(ready.timeouts_seconds, [60]);
    for (const branch of ["agent/a", "agent/b"]) {
      const check = JSON.parse(
        run(binary, ["--repo", dir, "verify", "main", branch], root),
      );
      assert.equal(check.verdict, "PASS");
      individual.push(check);
    }
    receipt = JSON.parse(
      run(
        binary,
        ["--repo", dir, "verify", "agent/a", "agent/b"],
        root,
        compatible ? 0 : 1,
      ),
    );
    assert.equal(receipt.verdict, compatible ? "PASS" : "FAIL");
    if (compatible) {
      const a = git("rev-parse", "agent/a");
      git("update-ref", "refs/heads/agent/a", git("rev-parse", "main"));
      run(
        binary,
        [
          "--repo",
          dir,
          "land",
          "--receipt",
          receipt.id,
          "--target",
          "refs/heads/atlas/staging",
        ],
        root,
        1,
      );
      git("update-ref", "refs/heads/agent/a", a);
      write(
        ".atlas/config.json",
        JSON.stringify({
          ...config,
          checks: [{ ...config.checks[0], timeout_seconds: 59 }],
        }),
      );
      run(
        binary,
        [
          "--repo",
          dir,
          "land",
          "--receipt",
          receipt.id,
          "--target",
          "refs/heads/atlas/staging",
        ],
        root,
        1,
      );
      write(".atlas/config.json", JSON.stringify(config));
      const landed = JSON.parse(
        run(
          binary,
          [
            "--repo",
            dir,
            "land",
            "--receipt",
            receipt.id,
            "--target",
            "refs/heads/atlas/staging",
          ],
          root,
        ),
      );
      assert.equal(
        git("rev-parse", landed.commit + "^{tree}"),
        receipt.report.candidate_tree_oid,
      );
      run(
        binary,
        [
          "--repo",
          dir,
          "land",
          "--receipt",
          receipt.id,
          "--target",
          "refs/heads/atlas/staging",
        ],
        root,
        1,
      );
    } else
      run(
        binary,
        [
          "--repo",
          dir,
          "land",
          "--receipt",
          receipt.id,
          "--target",
          "refs/heads/atlas/staging",
        ],
        root,
        1,
      );
  } else {
    receipt = JSON.parse(
      run(binary, ["--repo", dir, "verify", "agent/a", "agent/b"], root, 3),
    );
    assert.equal(receipt.verdict, "NOT_VERIFIED");
  }
  let projectedEdge;
  if (referenced || packaged) {
    const graph = JSON.parse(run(binary, ["--repo", dir, "graph"], root));
    const symbols = new Map(graph.symbols.map((s) => [s.id, s]));
    const edge = graph.edges.find(
      (e) =>
        symbols.get(e.from_symbol_id)?.path === consumerFile &&
        symbols.get(e.to_symbol_id)?.path === authFile &&
        symbols.get(e.to_symbol_id)?.qualified_name === "AuthResponse" &&
        (referenced
          ? e.confidence.includes("source-name-mapped")
          : e.confidence === "compiler-bound"),
    );
    assert.ok(edge, "reference evidence must persist into the real graph");
    assert.ok(edge.source_sha);
    assert.match(edge.analyzer_version, /^atlas-ts\/5 /);
    projectedEdge = {
      source_sha: edge.source_sha,
      analyzer_version: edge.analyzer_version,
      confidence: edge.confidence,
      from: symbols.get(edge.from_symbol_id),
      to: symbols.get(edge.to_symbol_id),
    };
  }
  evidence.push({
    fixture: compatible ? "compatible" : "incompatible",
    ...(imported ? { import_report: importReport } : {}),
    directory: dir,
    classification: report.classification,
    individual_diagnostics: {
      left: report.evidence.states.left.diagnostics.length,
      right: report.evidence.states.right.diagnostics.length,
    },
    individual_receipts: individual,
    tree: report.candidate_tree_oid,
    receipt,
    ...(projectedEdge ? { projected_edge: projectedEdge } : {}),
  });
}
let scopeDrop;
if (configured || referenced || packaged) {
  const dir = evidence[0].directory,
    git = (...args) => run("git", args, dir);
  git("checkout", "-b", "agent/narrow", "agent/a");
  const file = path.join(dir, "tsconfig.json"),
    settings = JSON.parse(fs.readFileSync(file, "utf8"));
  if (referenced) settings.references = [{ path: "./packages/api" }];
  else {
    settings.exclude ??= [];
    settings.exclude.push(consumerFile);
  }
  fs.writeFileSync(file, JSON.stringify(settings));
  git("commit", "-am", "narrow candidate analysis scope");
  const report = JSON.parse(
    run(
      binary,
      ["--repo", dir, "preflight", "agent/narrow", "agent/b"],
      root,
      3,
    ),
  );
  assert.equal(report.classification, "UNKNOWN");
  assert.ok(
    report.evidence.limitations.some(
      (l) =>
        l.includes("omits previously analyzed") && l.includes(consumerFile),
    ),
  );
  const receipt = JSON.parse(
    run(binary, ["--repo", dir, "verify", "agent/narrow", "agent/b"], root, 3),
  );
  assert.equal(receipt.verdict, "NOT_VERIFIED");
  if (image) {
    assert.equal(receipt.checks.length, 1);
    assert.equal(receipt.checks[0].status, "PASS");
  }
  run(
    binary,
    [
      "--repo",
      dir,
      "land",
      "--receipt",
      receipt.id,
      "--target",
      "refs/heads/atlas/staging",
    ],
    root,
    1,
  );
  scopeDrop = { classification: report.classification, receipt };
  console.error("scope drop: UNKNOWN; gate NOT_VERIFIED");
}
const result = {
  executed_at: new Date().toISOString(),
  configuration_mode: imported ? "explicit-imported-packages" : packaged
    ? "git-snapshot-packages"
    : referenced
      ? "project-references"
      : configured
        ? "local-tsconfig"
        : "atlas-defaults",
  image: image || null,
  evidence,
  ...(scopeDrop ? { scope_drop: scopeDrop } : {}),
};
if (process.env.ATLAS_EVIDENCE_FILE) {
  fs.writeFileSync(
    process.env.ATLAS_EVIDENCE_FILE,
    JSON.stringify(result, null, 2),
  );
}
if (asText) console.log(demoSummary(result));
else if (process.env.ATLAS_EVIDENCE_FILE) {
  console.log(
    JSON.stringify(
      evidence.map((e) => ({
        fixture: e.fixture,
        classification: e.classification,
        verdict: e.receipt.verdict,
      })),
    ),
  );
} else console.log(JSON.stringify(result, null, 2));

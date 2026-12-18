import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const root = path.resolve(import.meta.dirname, "..");
const binary = path.join(
  root,
  "bin",
  process.platform === "win32" ? "atlas.exe" : "atlas",
);
const base = fs.realpathSync(os.tmpdir()),
  repo = fs.mkdtempSync(path.join(base, "atlas-mcp-smoke-"));
const emptyGitConfig = process.platform === "win32" ? "NUL" : os.devNull;
const env = {
  ...process.env,
  GIT_CONFIG_GLOBAL: emptyGitConfig,
  GIT_CONFIG_NOSYSTEM: "1",
};
for (const key of Object.keys(env))
  if (
    key.startsWith("GIT_") &&
    !["GIT_CONFIG_GLOBAL", "GIT_CONFIG_NOSYSTEM"].includes(key)
  )
    delete env[key];
const checks = [];
async function server(executable, action) {
  const client = new Client(
    { name: "atlas-mcp-smoke", version: "1" },
    { capabilities: {} },
  );
  const transport = new StdioClientTransport({
    command: executable === binary ? binary : process.execPath,
    args:
      executable === binary
        ? ["--repo", repo, "mcp"]
        : [path.join(root, "adapters/mcp/server.mjs"), repo],
    stderr: "pipe",
    env: {
      ATLAS_BINARY: executable,
      ATLAS_ANALYZER: path.join(root, "analyzers/typescript/worker.mjs"),
      GIT_CONFIG_GLOBAL: emptyGitConfig,
      GIT_CONFIG_NOSYSTEM: "1",
      TMPDIR: base,
      TMP: base,
      TEMP: base,
    },
  });
  try {
    await client.connect(transport);
    await action(client);
  } finally {
    await client.close();
  }
}
try {
  const git = (args) =>
    execFileSync("git", args, {
      cwd: repo,
      env,
      encoding: "utf8",
      windowsHide: true,
      timeout: 30000,
    });
  git(["init", "--object-format=sha1", "-b", "main"]);
  git(["config", "core.autocrlf", "false"]);
  fs.writeFileSync(path.join(repo, "index.ts"), "export const value = 1;\n");
  git(["add", "index.ts"]);
  git([
    "-c",
    "user.name=ATLAS Fixture",
    "-c",
    "user.email=fixture@atlas.invalid",
    "commit",
    "-m",
    "MCP fixture",
  ]);
  git(["checkout", "-b", "agent/a"]);
  fs.writeFileSync(path.join(repo, "left.ts"), "export const left = 2;\n");
  git(["add", "left.ts"]);
  git([
    "-c",
    "user.name=ATLAS Fixture",
    "-c",
    "user.email=fixture@atlas.invalid",
    "commit",
    "-m",
    "left",
  ]);
  git(["checkout", "-b", "agent/b", "main"]);
  fs.writeFileSync(path.join(repo, "right.ts"), "export const right = 3;\n");
  git(["add", "right.ts"]);
  git([
    "-c",
    "user.name=ATLAS Fixture",
    "-c",
    "user.email=fixture@atlas.invalid",
    "commit",
    "-m",
    "right",
  ]);
  const initialHead = git(["rev-parse", "HEAD"]).trim();
  execFileSync(binary, ["--repo", repo, "init"], {
    env,
    windowsHide: true,
    timeout: 30000,
  });
  await server(binary, async (client) => {
    const tools = (await client.listTools()).tools;
    assert.deepEqual(
      tools.map((t) => t.name),
      [
        "atlas_status",
        "atlas_preflight",
        "atlas_verify",
        "atlas_doctor",
        "atlas_graph",
        "atlas_inspect",
        "atlas_receipt",
        "atlas_task_create",
        "atlas_task_update",
      ],
    );
    assert.equal(
      tools.find((t) => t.name === "atlas_verify").annotations.readOnlyHint,
      false,
    );
    checks.push(
      "actual atlas mcp entrypoint, stdio discovery and execution annotation",
    );
    const status = await client.callTool({
      name: "atlas_status",
      arguments: {},
    });
    assert.equal(status.isError, undefined);
    assert.equal(status.structuredContent.schema_version, "1");
    checks.push("actual CLI object status");
    const preflight = await client.callTool({
      name: "atlas_preflight",
      arguments: { left: "agent/a", right: "agent/b" },
    });
    assert.equal(preflight.isError, undefined, JSON.stringify(preflight));
    assert.equal(
      preflight.structuredContent.classification,
      "NO_DETECTED_CONFLICT",
    );
    assert.equal(preflight.structuredContent.gate, "NOT_VERIFIED");
    checks.push("offline static analysis does not grant verification");
    const verify = await client.callTool({
      name: "atlas_verify",
      arguments: { left: "agent/a", right: "agent/b" },
    });
    assert.equal(verify.structuredContent.verdict, "NOT_VERIFIED");
    checks.push("missing approved policy cannot become PASS");
    const call = (name, args = {}) =>
      client.callTool({ name, arguments: args });
    const checked = await call("atlas_receipt", {
      id: verify.structuredContent.id,
    });
    assert.equal(checked.structuredContent.id, verify.structuredContent.id);
    assert.equal(checked.structuredContent.verdict, "NOT_VERIFIED");
    assert.equal((await call("atlas_doctor")).isError, undefined);
    const graph = await call("atlas_graph");
    assert.ok(Array.isArray(graph.structuredContent.sessions));
    const inspect = await call("atlas_inspect", { branch: "agent/a" });
    assert.equal(inspect.structuredContent.branch, "agent/a");
    for (const name of [
      "atlas_graph",
      "atlas_inspect",
      "atlas_task_create",
      "atlas_task_update",
    ]) {
      assert.equal(
        tools.find((tool) => tool.name === name).annotations.readOnlyHint,
        false,
      );
    }
    checks.push(
      "doctor, graph, branch and intact receipt lookup through real stdio",
    );
    const created = await call("atlas_task_create", {
      title: "MCP planning & review",
    });
    assert.match(created.structuredContent.id, /^[A-Z0-9]+$/);
    const id = created.structuredContent.id;
    for (const status of ["in_progress", "completed"]) {
      const update = await call("atlas_task_update", { id, status });
      assert.deepEqual(update.structuredContent, { id, status });
    }
    assert.equal(
      (await call("atlas_task_update", { id, status: "open" })).isError,
      true,
    );
    checks.push(
      "local MCP task creation and admissible transitions preserve the terminal state",
    );
    for (const left of ["a/../../private", "a/./b", "a//b"]) {
      const denied = await client.callTool({
        name: "atlas_verify",
        arguments: { left, right: "main" },
      });
      assert.equal(denied.isError, true);
      assert.equal(denied.content[0].text, "Invalid tool or arguments");
    }
    checks.push("prefixed invalid branch components refused before execution");
    assert.equal(git(["rev-parse", "HEAD"]).trim(), initialHead);
  });
  await server(process.execPath, async (client) => {
    const failed = await client.callTool({
      name: "atlas_status",
      arguments: {},
    });
    assert.equal(failed.isError, true);
    assert.equal(failed.content[0].text, "ATLAS execution unavailable");
    assert.equal(failed.structuredContent, undefined);
    checks.push("actual incompatible child executable returns a private error");
    assert.equal((await client.listTools()).tools.length, 9);
    checks.push("server responds after a child failure");
  });
  console.log(
    JSON.stringify({
      schema_version: "1",
      checks: checks.length,
      completed: true,
      cases: checks,
      provider_calls: false,
      container_checks_run: false,
    }),
  );
} finally {
  assert.equal(path.dirname(fs.realpathSync(repo)), base);
  assert.ok(
    path.basename(repo).startsWith("atlas-mcp-smoke-") &&
      !fs.lstatSync(repo).isSymbolicLink(),
  );
  fs.rmSync(repo, { recursive: true, force: true });
}

import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import path from "node:path";
test("real stdio server exposes tools including guarded verify and rejects argument injection", async (t) => {
  const root = path.resolve(import.meta.dirname, "../..");
  const client = new Client(
    { name: "atlas-test", version: "1" },
    { capabilities: {} },
  );
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [path.join(root, "adapters/mcp/server.mjs"), root],
    stderr: "pipe",
  });
  await client.connect(transport);
  t.after(() => client.close());
  const list = await client.listTools();
  assert.deepEqual(
    list.tools.map((t) => t.name),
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
  const verifyTool = list.tools.find((t) => t.name === "atlas_verify");
  assert.equal(
    verifyTool.annotations.readOnlyHint,
    false,
    "verify tool must not be read-only",
  );
  const status = await client.callTool({ name: "atlas_status", arguments: {} });
  const statusData =
    status.structuredContent || JSON.parse(status.content[0].text);
  assert.equal(statusData.schema_version, "1");
  const denied = await client.callTool({
    name: "atlas_preflight",
    arguments: { left: "--repo", right: "main" },
  });
  assert.equal(denied.isError, true);
  const verifyDenied = await client.callTool({
    name: "atlas_verify",
    arguments: { left: "../../etc/passwd", right: "main" },
  });
  assert.equal(
    verifyDenied.isError,
    true,
    "verify must reject path traversal arguments",
  );
});
test("stdio server reports child failure, rejects prefixed dot paths and remains responsive", async (t) => {
  const root = path.resolve(import.meta.dirname, "../.."),
    client = new Client(
      { name: "atlas-failure-test", version: "1" },
      { capabilities: {} },
    );
  // Node is an actual executable that refuses ATLAS's --repo flag. No shell,
  // provider, repository script or synthesized verification receipt is involved.
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [path.join(root, "adapters/mcp/server.mjs"), root],
    env: { ATLAS_BINARY: process.execPath },
    stderr: "pipe",
  });
  await client.connect(transport);
  t.after(() => client.close());
  for (let i = 0; i < 2; i++) {
    const result = await client.callTool({
      name: "atlas_status",
      arguments: {},
    });
    assert.equal(result.isError, true);
    assert.equal(result.structuredContent, undefined);
    assert.equal(result.content[0].text, "ATLAS execution unavailable");
  }
  for (const left of ["a/../../private", "a/./b", "a//b"]) {
    const result = await client.callTool({
      name: "atlas_verify",
      arguments: { left, right: "main" },
    });
    assert.equal(result.isError, true);
    assert.equal(result.content[0].text, "Invalid tool or arguments");
  }
  for (const [name, args] of [
    ["atlas_inspect", { branch: "feature/./bad" }],
    ["atlas_receipt", { id: "-invalid" }],
    ["atlas_task_create", { title: "🍏".repeat(65) }],
    ["atlas_task_create", { title: "valid", approval: true }],
    ["atlas_task_update", { id: "valid", status: "unknown" }],
  ]) {
    const result = await client.callTool({ name, arguments: args });
    assert.equal(result.isError, true);
    assert.equal(result.content[0].text, "Invalid tool or arguments");
  }
  assert.equal((await client.listTools()).tools.length, 9);
});

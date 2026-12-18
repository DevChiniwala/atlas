import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import path from "node:path";
import { atlasCommand, validBranch, validBranches } from "./command.mjs";
const repo = path.resolve(process.argv[2] || "."),
  binary =
    process.env.ATLAS_BINARY ||
    path.resolve(
      import.meta.dirname,
      "../../bin",
      process.platform === "win32" ? "atlas.exe" : "atlas",
    );
const server = new Server(
  { name: "atlas", version: "0.1.0" },
  { capabilities: { tools: {} } },
);
const branch = {
  type: "string",
  minLength: 1,
  maxLength: 256,
  pattern: "^[A-Za-z0-9][A-Za-z0-9_./-]*$",
};
const recordID = {
  type: "string",
  minLength: 1,
  maxLength: 128,
  pattern: "^[A-Za-z0-9_][A-Za-z0-9_-]*$",
};
const validID = (value) =>
  typeof value === "string" &&
  value.length <= recordID.maxLength &&
  /^[A-Za-z0-9_][A-Za-z0-9_-]*$/.test(value);
const taskStatuses = ["open", "in_progress", "completed", "failed"];
const validTitle = (value) =>
  typeof value === "string" &&
  value.trim().length > 0 &&
  Buffer.byteLength(value) <= 256 &&
  !value.startsWith("-") &&
  !/[\u0000\r\n]/.test(value);

const tools = [
  {
    name: "atlas_status",
    description:
      "Read local worktree status. Does not execute repository code.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "atlas_preflight",
    description:
      "Analyze two committed branches offline. No detected conflict is not verification.",
    inputSchema: {
      type: "object",
      properties: { left: branch, right: branch },
      required: ["left", "right"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "atlas_verify",
    description:
      "Run approved container verification on two committed branches. Requires a pre-approved execution policy (atlas config approve). Creates an immutable receipt. This is NOT read-only — it executes container checks.",
    inputSchema: {
      type: "object",
      properties: { left: branch, right: branch },
      required: ["left", "right"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false },
  },
  {
    name: "atlas_doctor",
    description: "Check local tool availability and analyzer health.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "atlas_graph",
    description:
      "Return the change impact graph. May initialize or migrate the local ledger.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false },
  },
  {
    name: "atlas_inspect",
    description:
      "Inspect recorded impact for a branch. May initialize or migrate the local ledger.",
    inputSchema: {
      type: "object",
      properties: { branch },
      required: ["branch"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false },
  },
  {
    name: "atlas_receipt",
    description: "Read a verification receipt by ID and check its integrity.",
    inputSchema: {
      type: "object",
      properties: { id: recordID },
      required: ["id"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "atlas_task_create",
    description:
      "Create an advisory task in the local ledger and return its ID.",
    inputSchema: {
      type: "object",
      properties: { title: { type: "string", minLength: 1, maxLength: 256 } },
      required: ["title"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false },
  },
  {
    name: "atlas_task_update",
    description:
      "Update an advisory task status using the CLI's transition rules.",
    inputSchema: {
      type: "object",
      properties: {
        id: recordID,
        status: { type: "string", enum: taskStatuses },
      },
      required: ["id", "status"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false },
  },
];
server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools }));
server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
  const args = params.arguments || {};
  let command,
    timeout = 60000;
  if (params.name === "atlas_status" && Object.keys(args).length === 0)
    command = ["status"];
  else if (params.name === "atlas_preflight" && validBranches(args))
    command = ["preflight", args.left, args.right];
  else if (params.name === "atlas_verify" && validBranches(args)) {
    command = ["verify", args.left, args.right];
    timeout = 600000;
  } else if (params.name === "atlas_doctor" && Object.keys(args).length === 0)
    command = ["doctor"];
  else if (params.name === "atlas_graph" && Object.keys(args).length === 0)
    command = ["graph"];
  else if (
    params.name === "atlas_inspect" &&
    Object.keys(args).length === 1 &&
    validBranch(args.branch)
  )
    command = ["inspect", "--branch", args.branch];
  else if (
    params.name === "atlas_receipt" &&
    Object.keys(args).length === 1 &&
    validID(args.id)
  )
    command = ["receipt", "show", args.id];
  else if (
    params.name === "atlas_task_create" &&
    Object.keys(args).length === 1 &&
    validTitle(args.title)
  )
    command = ["task", "create", args.title];
  else if (
    params.name === "atlas_task_update" &&
    Object.keys(args).length === 2 &&
    validID(args.id) &&
    taskStatuses.includes(args.status)
  )
    command = ["task", "update", args.id, args.status];
  else
    return {
      isError: true,
      content: [{ type: "text", text: "Invalid tool or arguments" }],
    };
  return atlasCommand(binary, repo, command, { timeout });
});
await server.connect(new StdioServerTransport());

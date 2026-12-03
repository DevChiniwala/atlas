import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import path from "node:path";
import { atlasCommand, validBranches } from "./command.mjs";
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
  } else
    return {
      isError: true,
      content: [{ type: "text", text: "Invalid tool or arguments" }],
    };
  return atlasCommand(binary, repo, command, { timeout });
});
await server.connect(new StdioServerTransport());

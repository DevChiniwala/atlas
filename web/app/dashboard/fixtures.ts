import type { State, GraphView } from "./types";
export const fixture: State = {
  mode: "fixture",
  repository: { root: "examples/auth-contract — simulated display" },
  tasks: [],
  claims: [],
  events: [],
  graph: [],
  receipts: [
    {
      id: "fixture-incompatible",
      verdict: "FAIL",
      reason: "Combined contract typecheck failed",
      report: {
        candidate_tree_oid:
          "Fixture illustration — run pnpm demo for exact OIDs",
        classification: "CONTRACT_BREAK",
      },
      checks: [
        {
          name: "typecheck",
          status: "FAIL",
          log: "consumer.ts: Property 'userId' does not exist on type 'AuthResponse'.",
        },
      ],
    },
    {
      id: "fixture-compatible",
      verdict: "PASS",
      reason: "Backward-compatible API retains userId",
      report: {
        candidate_tree_oid:
          "Fixture illustration — run pnpm demo for exact OIDs",
        classification: "NO_DETECTED_CONFLICT",
      },
      checks: [
        {
          name: "typecheck",
          status: "PASS",
          log: "Illustrative successful check; see local receipts for actual output.",
        },
      ],
    },
  ],
};
export const fixtureGraph: GraphView = {
  sessions: [
    {
      id: "fix-s1",
      agent: "claude",
      branch_ref: "refs/heads/agent/auth",
      status: "completed",
      started_at: "2026-01-01T00:00:00Z",
      ended_at: "2026-01-01T00:05:00Z",
    },
    {
      id: "fix-s2",
      agent: "codex",
      branch_ref: "refs/heads/agent/client",
      status: "active",
      started_at: "2026-01-01T00:01:00Z",
    },
  ],
  changesets: [
    {
      id: "fix-cs1",
      session_id: "fix-s1",
      receipt_id: "fixture-incompatible",
      base_sha: "aaa111",
      head_sha: "bbb222",
      candidate_sha: "ddd444",
      created_at: "2026-01-01T00:03:00Z",
    },
  ],
  symbols: [
    {
      id: "fix-sym1",
      changeset_id: "fix-cs1",
      snapshot: "left",
      path: "src/auth.ts",
      qualified_name: "AuthResponse",
      kind: "interface",
      signature_hash: "def456",
      source_line: 5,
    },
    {
      id: "fix-sym2",
      changeset_id: "fix-cs1",
      snapshot: "right",
      path: "src/consumer.ts",
      qualified_name: "LoginPage",
      kind: "function",
      signature_hash: "ghi789",
      source_line: 1,
    },
  ],
  edges: [
    {
      id: "fix-e1",
      from_symbol_id: "fix-sym2",
      to_symbol_id: "fix-sym1",
      edge_kind: "reference",
      confidence: "compiler-bound",
    },
  ],
  decisions: [
    {
      id: "fix-d1",
      receipt_id: "fixture-incompatible",
      contract_path: "src/auth.ts",
      contract_name: "AuthResponse",
      assessment: "INCOMPATIBLE",
      reason: "userId renamed to subjectId",
      superseded_by: "",
    },
  ],
  stale_decisions: [],
};

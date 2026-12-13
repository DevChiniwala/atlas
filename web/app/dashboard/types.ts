export type Receipt = {
  id: string;
  verdict: string;
  reason: string;
  created_at?: string;
  report: {
    candidate_tree_oid: string;
    classification: string;
    input_shas?: string[];
    refs?: string[];
  };
  policy_hash?: string;
  target_ref?: string;
  checks: {
    name: string;
    status: string;
    log: string;
    duration_ms?: number;
    exit_code?: number;
    truncated?: boolean;
  }[];
};
export type State = {
  mode: string;
  repository: { root: string };
  tasks: { id: string; title: string; status: string }[];
  claims: { scope: string; agent: string; epoch: number; state: string; expires_ms: number }[];
  events: { sequence: number; type: string; recorded_at: string }[];
  receipts: Receipt[];
  graph: unknown[];
};
export type GSession = {
  id: string;
  agent: string;
  branch_ref: string;
  status: string;
  started_at: string;
  ended_at?: string;
};
export type GChangeset = {
  id: string;
  session_id: string;
  receipt_id?: string;
  base_sha: string;
  head_sha: string;
  candidate_sha: string;
  created_at: string;
};
export type GSymbol = {
  id: string;
  changeset_id: string;
  snapshot: string;
  path: string;
  qualified_name: string;
  kind: string;
  signature_hash: string;
  source_line?: number;
  commit_sha?: string;
};
export type GEdge = {
  id: string;
  from_symbol_id: string;
  to_symbol_id: string;
  edge_kind: string;
  confidence: string;
};
export type GDecision = {
  id: string;
  receipt_id: string;
  contract_path: string;
  contract_name: string;
  assessment: string;
  reason: string;
  superseded_by?: string;
};
export type GStale = {
  decision_id: string;
  contract_path: string;
  contract_name: string;
  old_signature_hash: string;
  assessment: string;
};
export type GraphView = {
  sessions: GSession[] | null;
  changesets: GChangeset[] | null;
  symbols: GSymbol[] | null;
  edges: GEdge[] | null;
  decisions: GDecision[] | null;
  stale_decisions: GStale[] | null;
};

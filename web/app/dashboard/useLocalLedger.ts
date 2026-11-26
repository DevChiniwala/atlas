"use client";
import { useEffect, useState } from "react";
import type { GraphView, State } from "./types";
import { fixture, fixtureGraph } from "./fixtures";
function useProjection<T>(
  path: string,
  token: string,
  initial: T,
  interval: number,
  valid: (value: unknown) => boolean,
) {
  const [revision, setRevision] = useState(0);
  const [refreshed, setRefreshed] = useState("");
  const [data, setData] = useState(initial),
    [ready, setReady] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      try {
        const response = await fetch(path, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        if (!response.ok) throw Error(`Local API returned ${response.status}`);
        const value = await response.json();
        if (!valid(value))
          throw Error("Local API returned an invalid projection");
        if (!controller.signal.aborted) {
          setData(value);
          setReady(true);
          setRefreshed(new Date().toISOString());
          setError("");
        }
      } catch (e) {
        if (!controller.signal.aborted)
          setError(e instanceof Error ? e.message : "Local API unavailable");
      }
      if (!controller.signal.aborted) timer = setTimeout(refresh, interval);
    };
    refresh();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [path, token, interval, valid, revision]);
  return {
    data: token ? data : initial,
    ready,
    error: token ? error : "",
    refreshed,
    retry: () => setRevision((n) => n + 1),
  };
}
const stateValid = (value: unknown): boolean => {
  const s = value as State;
  return (
    !!s &&
    s.mode === "live" &&
    typeof s.repository?.root === "string" &&
    Array.isArray(s.tasks) &&
    s.tasks.every(
      (t) =>
        t &&
        typeof t.id === "string" &&
        typeof t.title === "string" &&
        typeof t.status === "string",
    ) &&
    Array.isArray(s.claims) &&
    s.claims.every(
      (c) =>
        c &&
        typeof c.scope === "string" &&
        typeof c.agent === "string" &&
        typeof c.state === "string",
    ) &&
    Array.isArray(s.events) &&
    s.events.every(
      (e) =>
        e &&
        typeof e.sequence === "number" &&
        typeof e.type === "string" &&
        typeof e.recorded_at === "string",
    ) &&
    Array.isArray(s.receipts) &&
    s.receipts.every(
      (r) =>
        r &&
        typeof r.id === "string" &&
        typeof r.verdict === "string" &&
        typeof r.reason === "string" &&
        typeof r.report?.candidate_tree_oid === "string" &&
        typeof r.report?.classification === "string" &&
        Array.isArray(r.checks) &&
        r.checks.every(
          (c) =>
            c &&
            typeof c.name === "string" &&
            typeof c.status === "string" &&
            typeof c.log === "string",
        ),
    )
  );
};
const graphFields: Record<string, string[]> = {
  sessions: ["id", "agent", "branch_ref", "status", "started_at"],
  changesets: [
    "id",
    "session_id",
    "base_sha",
    "head_sha",
    "candidate_sha",
    "created_at",
  ],
  symbols: [
    "id",
    "changeset_id",
    "snapshot",
    "path",
    "qualified_name",
    "kind",
    "signature_hash",
  ],
  edges: ["id", "from_symbol_id", "to_symbol_id", "edge_kind", "confidence"],
  decisions: [
    "id",
    "receipt_id",
    "contract_path",
    "contract_name",
    "assessment",
    "reason",
  ],
  stale_decisions: [
    "decision_id",
    "contract_path",
    "contract_name",
    "old_signature_hash",
    "assessment",
  ],
};
const graphValid = (value: unknown): boolean => {
  if (!value || typeof value !== "object") return false;
  return Object.entries(graphFields).every(([key, fields]) => {
    const rows = (value as Record<string, unknown>)[key];
    return (
      rows === null ||
      (Array.isArray(rows) &&
        rows.every(
          (row) =>
            row &&
            typeof row === "object" &&
            fields.every((field) => typeof row[field] === "string"),
        ))
    );
  });
};
export function useLocalLedger() {
  const [token, setToken] = useState(""),
    [initialized, setInitialized] = useState(false);
  useEffect(() => {
    const fragment = new URLSearchParams(location.hash.slice(1)).get("token");
    let saved = "";
    try {
      saved = sessionStorage.getItem("atlas-token") || "";
      if (fragment) sessionStorage.setItem("atlas-token", fragment);
    } catch {}
    if (fragment)
      history.replaceState(null, "", location.pathname + location.search);
    setToken(fragment || saved);
    setInitialized(true);
  }, []);
  return {
    token,
    disconnect: () => {
      try {
        sessionStorage.removeItem("atlas-token");
      } catch {}
      setToken("");
    },
    initialized,
    state: useProjection("/api/v1/state", token, fixture, 5000, stateValid),
    graph: useProjection(
      "/api/v1/graph",
      token,
      fixtureGraph,
      8000,
      graphValid,
    ),
  };
}

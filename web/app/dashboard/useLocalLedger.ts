"use client";
import { useEffect, useState } from "react";
import type { GraphView, State } from "./types";
import { receiptValid } from "./validation";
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
      let delay = interval;
      try {
        const response = await fetch(path, {
          headers: { Authorization: `Bearer ${token}` },
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(10000),
          ]),
        });
        if (response.status === 429) {
          const seconds = Number(response.headers.get("Retry-After"));
          delay =
            Number.isFinite(seconds) && seconds > 0
              ? Math.max(interval, Math.min(60, seconds) * 1000)
              : 60000;
        }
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
      if (!controller.signal.aborted) timer = setTimeout(refresh, delay);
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
    s.receipts.every(receiptValid)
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
    [initialized, setInitialized] = useState(false),
    [localConnectionAllowed, setLocalConnectionAllowed] = useState(false);
  useEffect(() => {
    const allowed =
      ["http:", "https:"].includes(location.protocol) &&
      ["127.0.0.1", "localhost", "[::1]"].includes(location.hostname);
    const params = new URLSearchParams(location.hash.slice(1));
    const fragment = params.get("token");
    // Remove even an empty token before rendering either mode. Hosted exports
    // must never retain a local credential or send it to their own /api routes.
    if (params.has("token"))
      history.replaceState(null, "", location.pathname + location.search);
    let saved = "";
    try {
      if (allowed) {
        saved = sessionStorage.getItem("atlas-token") || "";
        if (fragment) sessionStorage.setItem("atlas-token", fragment);
      } else sessionStorage.removeItem("atlas-token");
    } catch {}
    setToken(allowed ? fragment || saved : "");
    setLocalConnectionAllowed(allowed);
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
    localConnectionAllowed,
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

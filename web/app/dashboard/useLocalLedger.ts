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
  }, [path, token, interval, valid]);
  return { data, ready, error };
}
const stateValid = (value: unknown): boolean => {
  const s = value as State;
  return (
    !!s &&
    s.mode === "live" &&
    typeof s.repository?.root === "string" &&
    ["tasks", "claims", "events", "receipts"].every((key) =>
      Array.isArray(s[key as keyof State]),
    )
  );
};
const graphValid = (value: unknown): boolean =>
  !!value &&
  [
    "sessions",
    "changesets",
    "symbols",
    "edges",
    "decisions",
    "stale_decisions",
  ].every((key) => {
    const field = (value as Record<string, unknown>)[key];
    return field === null || Array.isArray(field);
  });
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
    if (fragment) history.replaceState(null, "", location.pathname);
    setToken(fragment || saved);
    setInitialized(true);
  }, []);
  return {
    token,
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

"use client";
import { useEffect, useState } from "react";
import ReceiptCard from "./ReceiptCard";
import type { Receipt } from "../types";
export default function ReceiptLookup({ token }: { token: string }) {
  const [id, setID] = useState(""),
    [receipt, setReceipt] = useState<Receipt>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [requested, setRequested] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const value = new URLSearchParams(location.search).get("receipt");
    if (value) {
      setID(value);
      setRequested(value);
    }
  }, []);
  useEffect(() => {
    if (!requested) return;
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(requested)) {
      setError("Invalid receipt ID");
      return;
    }
    const controller = new AbortController();
    setBusy(true);
    setError("");
    setReceipt(undefined);
    async function fetchReceipt() {
      try {
        const r = await fetch(
          `/api/v1/receipts/${encodeURIComponent(requested)}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(10000),
            ]),
          },
        );
        if (!r.ok) throw Error(`Receipt returned ${r.status}`);
        const value = await r.json();
        if (
          value?.id !== requested ||
          typeof value.verdict !== "string" ||
          typeof value.reason !== "string" ||
          typeof value.report?.candidate_tree_oid !== "string" ||
          typeof value.report?.classification !== "string" ||
          !Array.isArray(value.checks) ||
          !value.checks.every(
            (c: Record<string, unknown>) =>
              c &&
              typeof c.name === "string" &&
              typeof c.status === "string" &&
              typeof c.log === "string",
          )
        )
          throw Error("Invalid receipt response");
        if (!controller.signal.aborted) setReceipt(value);
      } catch (e) {
        if (!controller.signal.aborted)
          setError(e instanceof Error ? e.message : "Receipt unavailable");
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    }
    fetchReceipt();
    return () => controller.abort();
  }, [requested, token, revision]);
  function load() {
    const url = new URL(location.href);
    url.searchParams.set("receipt", id);
    history.replaceState(null, "", url.pathname + url.search);
    setRequested(id);
    setRevision((n) => n + 1);
  }
  return (
    <section className="panel">
      <h2>Find a durable receipt</h2>
      <label>
        Receipt ID
        <input
          value={id}
          onChange={(e) => {
            setID(e.target.value);
            setReceipt(undefined);
          }}
          disabled={busy}
        />
      </label>
      <button onClick={load} disabled={busy || !id.trim()}>
        Load receipt
      </button>
      {error && <p role="alert">{error}</p>}
      {receipt && <ReceiptCard receipt={receipt} />}
    </section>
  );
}

"use client";
import { useEffect, useState } from "react";
type Policy = {
  status: string;
  approved: boolean;
  policy_hash?: string;
  image?: string;
  checks?: { index: number; timeout_seconds: number; argument_count: number }[];
};
export default function PolicyView({ token }: { token: string }) {
  const [policy, setPolicy] = useState<Policy>(),
    [error, setError] = useState("");
  useEffect(() => {
    const c = new AbortController();
    fetch("/api/v1/policy", {
      headers: { Authorization: `Bearer ${token}` },
      signal: c.signal,
    })
      .then(async (r) => {
        if (!r.ok) throw Error(`Policy returned ${r.status}`);
        const p = await r.json();
        if (
          !["valid", "invalid", "missing"].includes(p.status) ||
          typeof p.approved !== "boolean" ||
          (p.status === "valid" &&
            (typeof p.policy_hash !== "string" ||
              typeof p.image !== "string" ||
              !Array.isArray(p.checks) ||
              !p.checks.every(
                (c: Record<string, unknown>) =>
                  c &&
                  Number.isInteger(c.index) &&
                  Number.isInteger(c.timeout_seconds) &&
                  Number.isInteger(c.argument_count),
              )))
        )
          throw Error("Invalid policy response");
        setPolicy(p);
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      });
    return () => c.abort();
  }, [token]);
  return (
    <section className="panel">
      <h2>Current verification policy</h2>
      {error ? (
        <p role="alert">{error}</p>
      ) : !policy ? (
        <p role="status">Loading policy…</p>
      ) : (
        <>
          <p>
            Status: {policy.status}. Local approval:{" "}
            {policy.approved ? "approved" : "not approved"}.
          </p>
          {policy.policy_hash && (
            <p className="wrap">
              Policy hash: <code>{policy.policy_hash}</code>
            </p>
          )}
          {policy.image && (
            <p className="wrap">
              Image: <code>{policy.image}</code>
            </p>
          )}
          {policy.checks?.map((c) => (
            <p key={c.index}>
              Check {c.index + 1}: {c.timeout_seconds}s limit,{" "}
              {c.argument_count} arguments.
            </p>
          ))}
          <p>
            Command names and arguments are withheld because they can contain
            credentials. Review .atlas/config.json locally; policy approval
            remains an explicit CLI action.
          </p>
        </>
      )}
    </section>
  );
}

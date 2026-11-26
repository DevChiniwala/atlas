"use client";
import ConflictEvidence from "./ConflictEvidence";
import { useEffect, useState } from "react";
type Branch = { ref: string; sha: string };
export default function InspectionTab({ token }: { token: string }) {
  const [branches, setBranches] = useState<Branch[]>([]),
    [left, setLeft] = useState(""),
    [right, setRight] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [report, setReport] = useState<Record<string, unknown>>(),
    [truncated, setTruncated] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/v1/branches", {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then(async (r) => {
        if (!r.ok) throw Error(`Branches returned ${r.status}`);
        const data = await r.json();
        if (
          !Array.isArray(data.branches) ||
          !data.branches.every(
            (b: Branch) =>
              typeof b.ref === "string" && typeof b.sha === "string",
          )
        )
          throw Error("Invalid branch response");
        setBranches(data.branches);
        setTruncated(data.truncated === true);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [token]);
  async function inspect() {
    setBusy(true);
    setError("");
    setReport(undefined);
    try {
      const r = await fetch("/api/v1/preflight", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ left, right }),
        signal: AbortSignal.timeout(50000),
      });
      if (!r.ok) throw Error(`Preflight returned ${r.status}`);
      const value = await r.json();
      if (
        typeof value.classification !== "string" ||
        !Array.isArray(value.input_shas)
      )
        throw Error("Invalid preflight report");
      setReport(value);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Preflight unavailable");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <h2>Inspect combined changes</h2>
      <p>
        Preflight compares immutable commits without executing repository
        checks. A clean report is not verification approval.
      </p>
      {error && (
        <p role="alert" className="bad">
          {error}
        </p>
      )}
      {truncated && (
        <p>
          Only the first 500 local branches are listed. Use the CLI for other
          refs.
        </p>
      )}
      <div className="verify-form">
        {(["Left", "Right"] as const).map((label) => (
          <label key={label}>
            {label} branch
            <select
              value={label === "Left" ? left : right}
              disabled={busy}
              onChange={(e) => {
                (label === "Left" ? setLeft : setRight)(e.target.value);
                setReport(undefined);
              }}
            >
              <option value="">Select a branch</option>
              {branches.map((b) => (
                <option
                  key={b.ref}
                  value={b.ref}
                  disabled={!/^[A-Za-z0-9][A-Za-z0-9_./-]{0,255}$/.test(b.ref)}
                >
                  {b.ref} ({b.sha.slice(0, 12)})
                </option>
              ))}
            </select>
          </label>
        ))}
        <button
          className="primary"
          disabled={busy || !left || !right || left === right}
          onClick={inspect}
        >
          {busy ? "Inspecting…" : "Run preflight"}
        </button>
      </div>
      {report && (
        <>
          <h3>{String(report.classification)}</h3>
          <p>
            Gate: {String(report.gate)}. This report records the commits below;
            rerun after branch changes.
          </p>
          <ConflictEvidence report={report} />
          <details>
            <summary>Commit and conflict evidence</summary>
            <pre>{JSON.stringify(report, null, 2)}</pre>
          </details>
        </>
      )}
    </section>
  );
}

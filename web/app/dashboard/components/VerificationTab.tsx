"use client";
import { useEffect, useRef, useState } from "react";
type Job = { id: string; state: string };
export default function VerificationTab({ token }: { token: string }) {
  const [left, setLeft] = useState("agent/a"),
    [right, setRight] = useState("agent/b");
  const [approved, setApproved] = useState(false),
    [busy, setBusy] = useState(false),
    [job, setJob] = useState<Job>(),
    [error, setError] = useState(""),
    [pollError, setPollError] = useState("");
  const lock = useRef(false);
  const running = job?.state === "running";
  useEffect(() => {
    if (!running || !job) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const response = await fetch(
          `/api/v1/jobs/${encodeURIComponent(job.id)}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            signal: controller.signal,
          },
        );
        if (!response.ok) throw Error(`Job status returned ${response.status}`);
        const next = await response.json();
        if (typeof next.id !== "string" || typeof next.state !== "string")
          throw Error("Invalid job response");
        setJob(next);
        setPollError("");
      } catch (e) {
        if (!controller.signal.aborted)
          setPollError(
            e instanceof Error ? e.message : "Job status unavailable",
          );
      }
      if (!controller.signal.aborted) timer = setTimeout(poll, 1500);
    };
    timer = setTimeout(poll, 1500);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [running, job?.id, token]);
  async function request(cancel = false) {
    if (lock.current || (!cancel && !approved)) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
        cancel
          ? `/api/v1/jobs/${encodeURIComponent(job!.id)}/cancel`
          : "/api/v1/verify",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: cancel ? undefined : JSON.stringify({ left, right, approved }),
        },
      );
      if (!response.ok)
        throw Error(
          `${cancel ? "Cancellation" : "Verification"} request returned ${response.status}`,
        );
      if (!cancel) {
        const next = await response.json();
        if (typeof next.id !== "string" || typeof next.state !== "string")
          throw Error("Invalid verification response");
        setJob(next);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <div className="panel">
      <h2>Run approved policy</h2>
      <p>
        Checks execute in a restricted local container. Review and approve the
        policy with the CLI first.
      </p>
      {(error || pollError) && (
        <p role="alert" className="bad">
          {error || pollError}. No successful outcome is assumed.
        </p>
      )}
      <div className="verify-form">
        <label>
          Left branch
          <input
            value={left}
            disabled={busy || running}
            onChange={(e) => setLeft(e.target.value)}
          />
        </label>
        <label>
          Right branch
          <input
            value={right}
            disabled={busy || running}
            onChange={(e) => setRight(e.target.value)}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={approved}
            onChange={(e) => setApproved(e.target.checked)}
          />{" "}
          I approve executing the configured checks.
        </label>
        <button
          className="primary"
          disabled={
            !approved || busy || running || !left.trim() || !right.trim()
          }
          onClick={() => request()}
        >
          Verify candidate
        </button>
        {job && (
          <p role="status">
            Job {job.state}{" "}
            {running && (
              <button
                className="theme"
                disabled={busy}
                onClick={() => request(true)}
              >
                Cancel
              </button>
            )}
          </p>
        )}
      </div>
    </div>
  );
}

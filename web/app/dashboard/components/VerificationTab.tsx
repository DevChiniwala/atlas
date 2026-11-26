"use client";
import { useEffect, useRef, useState } from "react";
import ReceiptCard from "./ReceiptCard";
import { jobValid, type VerificationJob as Job } from "../validation";

export default function VerificationTab({
  token,
  repository,
}: {
  token: string;
  repository: string;
}) {
  const [left, setLeft] = useState("agent/a"),
    [right, setRight] = useState("agent/b");
  const [approved, setApproved] = useState(false),
    [busy, setBusy] = useState(false),
    [job, setJob] = useState<Job>(),
    [error, setError] = useState(""),
    [pollError, setPollError] = useState("");
  const lock = useRef(false);
  const storageKey = `atlas-job:${repository}`;
  const running = job?.state === "running";
  useEffect(() => {
    try {
      const id = sessionStorage.getItem(storageKey);
      if (id && /^[A-Za-z0-9_-]{1,128}$/.test(id))
        setJob({ id, state: "running" });
    } catch {}
  }, [storageKey]);
  useEffect(() => {
    if (!job) return;
    try {
      if (job.state === "running") sessionStorage.setItem(storageKey, job.id);
      else sessionStorage.removeItem(storageKey);
    } catch {}
  }, [job, storageKey]);
  useEffect(() => {
    if (!running || !job) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      let delay = 1500;
      try {
        const response = await fetch(
          `/api/v1/jobs/${encodeURIComponent(job.id)}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(10000),
            ]),
          },
        );
        if (response.status === 404) {
          setJob({ ...job, state: "unavailable" });
          throw Error(
            "Job no longer exists; the server may have restarted. Check receipts before submitting again",
          );
        }
        if (response.status === 429) {
          const seconds = Number(response.headers.get("Retry-After"));
          delay =
            Number.isFinite(seconds) && seconds > 0
              ? Math.max(1500, Math.min(60, seconds) * 1000)
              : 60000;
        }
        if (!response.ok) throw Error(`Job status returned ${response.status}`);
        const next = await response.json();
        if (!jobValid(next) || next.id !== job.id)
          throw Error("Invalid job response");
        setJob(next);
        setPollError("");
      } catch (e) {
        if (!controller.signal.aborted)
          setPollError(
            e instanceof Error ? e.message : "Job status unavailable",
          );
      }
      if (!controller.signal.aborted) timer = setTimeout(poll, delay);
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
        if (!jobValid(next)) throw Error("Invalid verification response");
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
      {job?.error && <p role="alert">{job.error}</p>}
      {job?.receipt && <ReceiptCard receipt={job.receipt} />}
      {job?.state === "completed" && !job.receipt && (
        <p>
          No receipt was returned. Completion alone does not establish PASS.
        </p>
      )}
    </div>
  );
}

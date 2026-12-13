'use client';
import ConflictEvidence from './ConflictEvidence';
import { useEffect, useState } from 'react';
import {
  loadBranches,
  matchesReview,
  reviewFor,
  supportedRef,
  type Branch,
  type BranchChoice,
} from '../branches';

export default function InspectionTab({
  token,
  locked,
  review,
}: {
  token: string;
  locked: boolean;
  review: (choice: BranchChoice) => void;
}) {
  const [branches, setBranches] = useState<Branch[]>([]),
    [left, setLeft] = useState(''),
    [right, setRight] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [result, setResult] = useState<{ report: Record<string, unknown>; choice: BranchChoice }>(),
    [loading, setLoading] = useState(true),
    [truncated, setTruncated] = useState(false),
    [revision, setRevision] = useState(0),
    [notice, setNotice] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    loadBranches(token, controller.signal)
      .then(({ branches, truncated }) => {
        if (controller.signal.aborted) return;
        setBranches(branches);
        setTruncated(truncated);
        setLeft((ref) => (branches.some((b) => b.ref === ref) ? ref : ''));
        setRight((ref) => (branches.some((b) => b.ref === ref) ? ref : ''));
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          setResult(undefined);
          setBranches([]);
          setError(e.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token, revision]);
  const report = result?.report;
  const current = result && matchesReview(branches, result.choice);
  useEffect(() => {
    if (result && !current) {
      setResult(undefined);
      setNotice('Branch heads changed. Run preflight again for the current commits.');
    }
  }, [result, current]);
  async function inspect() {
    setBusy(true);
    setError('');
    setResult(undefined);
    setNotice('');
    try {
      const r = await fetch('/api/v1/preflight', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ left, right }),
        signal: AbortSignal.timeout(50000),
      });
      if (!r.ok) throw Error(`Preflight returned ${r.status}`);
      const value = await r.json();
      const choice = reviewFor(value, left, right);
      setResult({ report: value, choice });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Preflight unavailable');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <h2>Inspect combined changes</h2>
      <p>
        Compare committed changes without running repository checks. Verification requires a
        separate approval.
      </p>
      {error && (
        <p role="alert" className="bad">
          {error}
        </p>
      )}
      <button
        className="theme"
        disabled={busy || loading}
        onClick={() => setRevision((n) => n + 1)}
      >
        {loading ? 'Loading branches…' : 'Refresh branches'}
      </button>
      {notice && <p role="status">{notice}</p>}
      {!error && !loading && branches.length < 2 && (
        <p>Two committed local branches are required. Refresh this list after creating them.</p>
      )}
      {truncated && (
        <p>Only the first 500 local branches are listed. Use the CLI for other refs.</p>
      )}
      <div className="verify-form atlas-branch-form">
        {(['Left', 'Right'] as const).map((label) => (
          <label key={label}>
            {label} branch
            <select
              value={label === 'Left' ? left : right}
              disabled={busy || loading}
              onChange={(e) => {
                (label === 'Left' ? setLeft : setRight)(e.target.value);
                setNotice('');
                setResult(undefined);
              }}
            >
              <option value="">Select a branch</option>
              {branches.map((b) => (
                <option key={b.ref} value={b.ref} disabled={!supportedRef(b.ref)}>
                  {b.ref} ({b.sha.slice(0, 12)})
                </option>
              ))}
            </select>
          </label>
        ))}
        <button
          className="primary"
          disabled={busy || loading || !left || !right || left === right}
          onClick={inspect}
        >
          {busy ? 'Inspecting…' : 'Run preflight'}
        </button>
      </div>
      {report && result && current && (
        <>
          <div role="status" className="atlas-inspect-outcome">
            <h3>{String(report.classification)}</h3>
            <p>
              Gate <strong>{String(report.gate)}</strong>.{' '}
              {report.classification === 'TEXTUAL_CONFLICT'
                ? 'Resolve the Git conflict, commit the fix and inspect again.'
                : report.classification === 'CONTRACT_BREAK'
                  ? 'Compare the failing caller with the changed contract. Update one side and inspect again.'
                  : report.classification === 'UNKNOWN'
                    ? 'Review the missing evidence. Incomplete analysis blocks landing.'
                    : 'No static conflict detected. Verify this candidate before staging.'}
            </p>
          </div>
          {report.classification !== 'TEXTUAL_CONFLICT' && (
            <div className="atlas-next-action">
              <button
                type="button"
                className="theme"
                disabled={locked || busy || loading}
                onClick={() => review(result.choice)}
              >
                Review these branches
              </button>
              <span>
                {locked
                  ? 'Reconnect or finish the current job before reviewing another pair.'
                  : 'Opens Verification. Checks start only after you approve this run.'}
              </span>
            </div>
          )}
          <ConflictEvidence report={report} />
        </>
      )}
    </section>
  );
}

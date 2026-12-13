'use client';
import { useEffect, useRef, useState } from 'react';
import ReceiptCard from './ReceiptCard';
import { loadPolicy, PolicyHelp, usePolicy } from './PolicyView';
import { jobValid } from '../validation';
import { useJob } from '../useJob';
import { branchProblem, loadBranches, matchesReview, type BranchChoice } from '../branches';

type Props = {
  token: string;
  repository: string;
  draft: BranchChoice;
  setDraft: (draft: BranchChoice) => void;
  onLock: (locked: boolean) => void;
  active: boolean;
  connected: boolean;
  inspect: () => void;
  settings: () => void;
};
export default function VerificationTab({
  token,
  repository,
  draft,
  setDraft,
  onLock,
  active,
  connected,
  inspect,
  settings,
}: Props) {
  const { left, right, review } = draft;
  const { policy, error: policyError, reload } = usePolicy(token, active && connected);
  const { job, setJob, pollError, setPollError, running } = useJob(token, repository);
  const [approval, setApproval] = useState<BranchChoice>();
  const [submittedPolicy, setSubmittedPolicy] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [stale, setStale] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const pending = useRef<AbortController | null>(null);
  const problem = branchProblem(draft);
  const ready = connected && active && policy?.status === 'valid' && policy.approved;
  const locked = busy || running;
  const actual = job?.receipt;
  const changedTree =
    actual &&
    review &&
    (review.tree !== actual.report.candidate_tree_oid ||
      review.heads.some((sha, i) => sha !== actual.report.input_shas?.[i]));
  const changedPolicy = actual && submittedPolicy && submittedPolicy !== actual.policy_hash;
  const canApprove = ready && !locked && !problem && !stale && !changedTree && !changedPolicy;
  const approved = canApprove && approval === draft;

  useEffect(() => onLock(locked), [locked, onLock]);
  useEffect(() => {
    if (!active || !connected) setApproval(undefined);
  }, [active, connected]);
  useEffect(() => {
    if (!connected) pending.current?.abort();
    return () => pending.current?.abort();
  }, [connected, token]);
  useEffect(() => {
    setError('');
    setStale(false);
    setSubmittedPolicy(undefined);
    setApproval(undefined);
    if (review) {
      setJob(undefined);
      setPollError('');
      heading.current?.focus();
    }
  }, [draft, review]);

  // The server resolves names when it creates the candidate. The fresh lookups
  // catch movement since inspection. Only the receipt identifies tested OIDs.
  async function request(cancel = false) {
    if (pending.current || (cancel ? !running : !approved)) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError('');
    if (!cancel) {
      setApproval(undefined);
      setPollError('');
      setJob(undefined);
    }
    try {
      if (!cancel && review) {
        const { branches } = await loadBranches(token, controller.signal);
        if (!matchesReview(branches, draft)) {
          setStale(true);
          throw Error('Branch heads changed. No verification was submitted. Run preflight again.');
        }
      }
      if (!cancel) {
        const current = await loadPolicy(token, controller.signal);
        if (!current.approved || current.policy_hash !== policy?.policy_hash) {
          reload();
          throw Error(
            'Policy changed. No verification was submitted. Review the current policy before approving.',
          );
        }
      }
      if (controller.signal.aborted) return;
      const response = await fetch(
        cancel ? `/api/v1/jobs/${encodeURIComponent(job!.id)}/cancel` : '/api/v1/verify',
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: cancel ? undefined : JSON.stringify({ left, right, approved: true }),
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
        },
      );
      if (!response.ok) {
        if (!cancel && response.status === 422) {
          reload();
          throw Error('The local policy is missing, invalid or unapproved. Review it in Settings.');
        }
        if (!cancel && response.status === 429)
          throw Error(
            'Verification is busy or rate limited. Check recent receipts before retrying.',
          );
        throw Error(
          `${cancel ? 'Cancellation' : 'Verification'} request returned ${response.status}`,
        );
      }
      if (!cancel) {
        const next = await response.json();
        if (!jobValid(next))
          throw Error('Invalid verification response. Check receipts before retrying.');
        if (!controller.signal.aborted) {
          setSubmittedPolicy(policy?.policy_hash);
          setJob(next);
        }
      }
    } catch (e) {
      if (!controller.signal.aborted)
        setError(
          e instanceof Error && !(e instanceof DOMException || e instanceof TypeError)
            ? e.message
            : 'Could not confirm the request. Check recent receipts before retrying.',
        );
    } finally {
      pending.current = null;
      setBusy(false);
    }
  }
  function update(next: BranchChoice) {
    if (locked) return;
    setDraft(next);
    setJob(undefined);
    setPollError('');
  }
  return (
    <section className="panel atlas-verify" aria-labelledby="verify-heading">
      <div className="atlas-panel-head">
        <h2 id="verify-heading" ref={heading} tabIndex={-1}>
          Run approved policy
        </h2>
        <button type="button" className="theme" disabled={locked} onClick={inspect}>
          Inspect branches
        </button>
      </div>
      <p>Checks run in a restricted local container. The CLI controls policy approval.</p>
      <div className="atlas-policy-summary">
        <span>
          {!connected ? (
            'Local connection interrupted'
          ) : policyError ? (
            policyError
          ) : !policy ? (
            'Checking policy…'
          ) : ready ? (
            <>
              CLI approval recorded · {policy.checks?.length} required{' '}
              {policy.checks?.length === 1 ? 'check' : 'checks'} ·{' '}
              <code title={policy.policy_hash}>{policy.policy_hash?.slice(0, 12)}</code>
            </>
          ) : policy.status === 'missing' ? (
            'Run atlas init to create a policy.'
          ) : policy.status === 'invalid' ? (
            'Policy incomplete or invalid.'
          ) : (
            'Review and approve the policy in the CLI first.'
          )}
        </span>
        <button className="theme" type="button" onClick={settings}>
          Policy details
        </button>
        {connected && !ready && (policy || policyError) && (
          <button className="theme" type="button" onClick={reload}>
            Check again
          </button>
        )}
      </div>
      {active && connected && policy && !ready && <PolicyHelp />}
      {review && (
        <div className="atlas-review-pair">
          <strong>From preflight · {review.classification}</strong>
          <p>
            Verification resolves these names again. Compare the receipt with the commits below.
          </p>
        </div>
      )}
      <div className="verify-form">
        <div className="atlas-pair">
          {(['Left', 'Right'] as const).map((label, i) => (
            <div key={label}>
              <label>
                {label} branch
                <input
                  placeholder={i ? 'agent/b' : 'agent/a'}
                  spellCheck={false}
                  autoComplete="off"
                  value={i ? right : left}
                  disabled={locked}
                  onChange={(e) =>
                    update(i ? { left, right: e.target.value } : { left: e.target.value, right })
                  }
                />
              </label>
              {review && (
                <code className="atlas-head-id" title={review.heads[i]}>
                  {review.heads[i].slice(0, 12)}
                </code>
              )}
            </div>
          ))}
        </div>
        {problem && !running && <p role="status">{problem}</p>}
        <label className="atlas-consent">
          <input
            type="checkbox"
            disabled={!canApprove}
            checked={approved}
            onChange={(e) => setApproval(e.target.checked ? draft : undefined)}
          />
          I approve executing the configured checks.
        </label>
        <div className="atlas-next-action">
          <button className="primary" type="button" disabled={!approved} onClick={() => request()}>
            Verify candidate
          </button>
          <span>One run only. No branch will be updated.</span>
        </div>
      </div>
      {(error || pollError) && (
        <p role="alert" className="bad">
          {error || pollError} No successful outcome is assumed.
        </p>
      )}
      {job && (
        <p role="status" className="atlas-job-status">
          Job {job.state}{' '}
          {running && (
            <button className="theme" disabled={busy} onClick={() => request(true)}>
              Cancel
            </button>
          )}
        </p>
      )}
      {job?.error && <p role="alert">{job.error}</p>}
      {job && !submittedPolicy && job.state !== 'unavailable' && (
        <p>Restored from the job ID. Compare the receipt with your intended branches and policy.</p>
      )}
      {(changedTree || changedPolicy) && (
        <p role="alert" className="bad">
          {changedTree && 'The receipt covers different commits or a different tree. '}
          {changedPolicy && 'The recorded policy differs from the one reviewed. '}
          Run a new preflight and review the current policy before proceeding.
        </p>
      )}
      {job?.receipt && <ReceiptCard receipt={job.receipt} />}
      {job?.state === 'completed' && !job.receipt && (
        <p>No receipt was returned. Completion alone does not establish PASS.</p>
      )}
    </section>
  );
}

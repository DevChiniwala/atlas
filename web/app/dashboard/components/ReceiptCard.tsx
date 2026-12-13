'use client';
import { useState } from 'react';
import type { Receipt } from '../types';
export default function ReceiptCard({ receipt }: { receipt?: Receipt }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="panel">
      <div className="atlas-receipt-head">
        <h2>Verification evidence</h2>
        {receipt && (
          <span
            className={`badge ${receipt.verdict === 'PASS' ? 'good' : receipt.verdict === 'FAIL' ? 'bad' : 'atlas-unverified'}`}
          >
            {receipt.verdict}
          </span>
        )}
      </div>
      {receipt ? (
        <>
          <p>{receipt.reason}</p>
          <p className="wrap">
            Receipt: <code>{receipt.id}</code>
          </p>
          <div className="atlas-receipt-meta">
            <p className="eyebrow">CANDIDATE TREE</p>
            <code className="wrap">{receipt.report.candidate_tree_oid}</code>
          </div>
          {receipt.report.input_shas?.length === 2 && (
            <div className="atlas-input-summary">
              {receipt.report.input_shas.map((sha, i) => (
                <div key={i}>
                  <span>
                    {receipt.report.refs?.[i]?.replace(/^refs\/heads\//, '') ||
                      (i ? 'Right' : 'Left')}
                  </span>
                  <code title={sha}>{sha.slice(0, 12)}</code>
                </div>
              ))}
            </div>
          )}
          <p className="atlas-verdict-explanation">
            {receipt.verdict === 'PASS'
              ? 'Required checks passed for this candidate. Review the recorded inputs before staging.'
              : receipt.verdict === 'FAIL'
                ? 'Landing blocked. Resolve the conflict or failed check and verify the updated branches.'
                : 'Landing blocked. Required evidence is missing. Review the policy and environment, then verify again.'}
          </p>
          {!receipt.checks.length && <p>No checks recorded in this receipt.</p>}
          {receipt.checks.map((c) => (
            <div key={c.name}>
              <h3>
                {c.name} / {c.status}
              </h3>
              {c.status !== 'NOT_VERIFIED' && c.exit_code !== undefined && c.exit_code >= 0 && (
                <p>
                  Exit {c.exit_code}
                  {c.duration_ms !== undefined && <> · {c.duration_ms} ms</>}
                </p>
              )}
              <pre>{c.log || 'No stdout/stderr captured.'}</pre>
              {c.truncated && <p>Log truncated. Only the retained output is shown.</p>}
            </div>
          ))}
          <div className="atlas-receipt-footer">
            <details onToggle={(event) => setExpanded(event.currentTarget.open)}>
              <summary>Complete receipt metadata and evidence</summary>
              {expanded && <pre>{JSON.stringify(receipt, null, 2)}</pre>}
            </details>
            <button
              className="receipt-download"
              onClick={() => {
                const url = URL.createObjectURL(
                  new Blob([JSON.stringify(receipt, null, 2)], {
                    type: 'application/json',
                  }),
                );
                const a = document.createElement('a');
                a.href = url;
                a.download = 'atlas-receipt.json';
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
              }}
            >
              Download receipt JSON
            </button>
          </div>
          <p className="fine">
            Landing is a separate explicit CLI action. A receipt cannot authorize a changed input,
            target, or policy.
          </p>
        </>
      ) : (
        <p>Select a verification run.</p>
      )}
    </div>
  );
}

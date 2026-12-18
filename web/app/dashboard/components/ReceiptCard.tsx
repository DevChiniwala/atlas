'use client';
import { useEffect, useRef, useState } from 'react';
import { Icon, Verdict } from './DashboardIcon';
import type { Receipt } from '../types';

function CandidatePath({ receipt }: { receipt: Receipt }) {
  const { report } = receipt;
  const pair = report.refs?.length === 2 || report.input_shas?.length === 2;
  return (
    <div className="candidate-path">
      {pair && (
        <>
          <div className="input-names">
            {[0, 1].map((i) => {
              const ref =
                report.refs?.[i]?.replace(/^refs\/heads\//, '') ||
                (i ? 'Right input' : 'Left input');
              const sha = report.input_shas?.[i];
              return (
                <div key={i}>
                  <Icon name="branch" />
                  <span>
                    <b>{ref}</b>
                    {sha && <code title={sha}>{sha.slice(0, 12)}</code>}
                  </span>
                </div>
              );
            })}
          </div>
          <svg
            viewBox="0 0 84 88"
            className="merge-trace"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M4 20 H20 C46 20 35 44 57 44 H80 M4 68 H20 C46 68 35 44 57 44" />
            <circle cx="4" cy="20" r="3" />
            <circle cx="4" cy="68" r="3" />
            <circle cx="80" cy="44" r="3" />
          </svg>
        </>
      )}
      <div className="output-tree">
        <span>
          <Icon name="tree" />
          Candidate tree
        </span>
        <code>{report.candidate_tree_oid || 'Not recorded'}</code>
      </div>
    </div>
  );
}

function CopyID({ id }: { id: string }) {
  const [message, setMessage] = useState('');
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timeout.current), []);
  async function copy() {
    try {
      await navigator.clipboard.writeText(id);
      setMessage('Copied');
    } catch {
      setMessage('Select the ID to copy');
    }
    clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setMessage(''), 3000);
  }
  return (
    <button
      className="copy-id"
      type="button"
      aria-label="Copy receipt ID"
      onClick={copy}
      title="Copy receipt ID"
    >
      <Icon name="copy" />
      <span aria-live="polite">{message}</span>
    </button>
  );
}

function ReceiptSlip({ receipt }: { receipt: Receipt }) {
  const short = (value?: string) => (value ? value.slice(0, 12) : 'not recorded');
  const refs = (receipt.report.refs ?? []).map((ref) => ref.replace(/^refs\/heads\//, ''));
  const mark = receipt.verdict === 'PASS' ? '✓' : receipt.verdict === 'FAIL' ? '✕' : '◦';
  return (
    <figure className="atlas-slip" aria-label="Receipt summary">
      <div className="atlas-slip-paper">
        <div className="atlas-slip-row atlas-slip-title">
          <span>ATLAS</span>
          <span>Integration receipt</span>
        </div>
        <div className="atlas-slip-row">
          <span>receipt</span>
          <span>#{receipt.id}</span>
        </div>
        {receipt.created_at && (
          <div className="atlas-slip-row">
            <span>recorded</span>
            <span>{new Date(receipt.created_at).toLocaleString()}</span>
          </div>
        )}
        <hr />
        {refs.map((ref, i) => (
          <div className="atlas-slip-row" key={ref + i}>
            <span>{i === 0 ? 'inputs' : ''}</span>
            <span>{ref}</span>
          </div>
        ))}
        <div className="atlas-slip-row">
          <span>tree</span>
          <span>{short(receipt.report.candidate_tree_oid)}…</span>
        </div>
        <div className="atlas-slip-row">
          <span>policy</span>
          <span>{receipt.policy_hash ? short(receipt.policy_hash) + '…' : 'not recorded'}</span>
        </div>
        <hr />
        {receipt.checks.map((check, i) => (
          <div className="atlas-slip-row" key={check.name + i}>
            <span>check</span>
            <span>{`${check.name} · ${check.status}`}</span>
          </div>
        ))}
        <hr />
        <div className="atlas-slip-row atlas-slip-result">
          <span>result</span>
          <span className="atlas-slip-stamp" data-outcome={receipt.verdict}>
            {`${mark} ${receipt.verdict.replace(/_/g, ' ')}`}
          </span>
        </div>
        {receipt.target_ref && (
          <div className="atlas-slip-row">
            <span>target</span>
            <span>{receipt.target_ref.replace(/^refs\/heads\//, '')}</span>
          </div>
        )}
      </div>
    </figure>
  );
}
export default function ReceiptCard({
  receipt,
  openReceipt,
}: {
  receipt?: Receipt;
  openReceipt?: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  function download(r: Receipt) {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'atlas-receipt.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <section className="panel receipt-detail">
      <div className="atlas-receipt-head">
        <h2>Verification evidence</h2>
        {receipt && <Verdict value={receipt.verdict} />}
      </div>
      {receipt ? (
        <>
          <p className="receipt-reason">{receipt.reason}</p>
          {!openReceipt && <ReceiptSlip receipt={receipt} />}
          <CandidatePath receipt={receipt} />
          <div className="receipt-id-line">
            <span>Receipt ID</span>
            <code>{receipt.id}</code>
            <CopyID key={receipt.id} id={receipt.id} />
          </div>
          <div className="receipt-decision" data-outcome={receipt.verdict}>
            <Icon
              name={
                receipt.verdict === 'PASS' ? 'claim' : receipt.verdict === 'FAIL' ? 'fail' : 'pause'
              }
            />
            <p className="atlas-verdict-explanation">
              {receipt.verdict === 'PASS'
                ? 'Checks passed for this tree. Review the recorded inputs before staging.'
                : receipt.verdict === 'FAIL'
                  ? 'Landing blocked. Resolve the conflict or failed check and verify the updated branches.'
                  : 'Landing blocked. Required evidence is missing. Review the policy and environment, then verify again.'}
            </p>
          </div>
          {!receipt.checks.length && <p>No checks recorded in this receipt.</p>}
          {receipt.checks.map((c, i) => (
            <div className="check-detail" key={i}>
              <div>
                <h3>
                  {c.name} / {c.status}
                </h3>
                {c.status !== 'NOT_VERIFIED' && c.exit_code !== undefined && c.exit_code >= 0 && (
                  <p>
                    Exit {c.exit_code}
                    {c.duration_ms !== undefined && <> · {c.duration_ms} ms</>}
                  </p>
                )}
              </div>
              <pre>{c.log || 'No stdout/stderr captured.'}</pre>
              {c.truncated && <p>Log truncated. Only the retained output is shown.</p>}
            </div>
          ))}
          <div className="atlas-receipt-footer">
            <details onToggle={(event) => setExpanded(event.currentTarget.open)}>
              <summary>Complete receipt metadata and evidence</summary>
              {expanded && <pre>{JSON.stringify(receipt, null, 2)}</pre>}
            </details>
            <div className="receipt-actions">
              <button className="receipt-download" onClick={() => download(receipt)}>
                <Icon name="down" />
                Download receipt JSON
              </button>
              {openReceipt && (
                <button className="receipt-download" onClick={() => openReceipt(receipt.id)}>
                  Open in Verification
                  <Icon name="up" />
                </button>
              )}
            </div>
          </div>
          <p className="fine">
            Landing is a separate explicit CLI action. A receipt cannot authorize a changed input,
            target, or policy.
          </p>
        </>
      ) : (
        <p>Select a verification run.</p>
      )}
    </section>
  );
}

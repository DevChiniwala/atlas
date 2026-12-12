'use client';
import type { Receipt } from '../types';
export default function ReceiptCard({ receipt }: { receipt?: Receipt }) {
  return (
    <div className="panel">
      <div className="atlas-receipt-head">
        <h2>Verification evidence</h2>
        {receipt && (
          <span className={`badge ${receipt.verdict === 'PASS' ? 'good' : 'bad'}`}>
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
          {receipt.checks.map((c) => (
            <div key={c.name}>
              <h3>
                {c.name} / {c.status}
              </h3>
              <pre>{c.log || 'No stdout/stderr captured.'}</pre>
            </div>
          ))}
          <div className="atlas-receipt-footer">
            <details>
              <summary>Complete receipt metadata and evidence</summary>
              <pre>{JSON.stringify(receipt, null, 2)}</pre>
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

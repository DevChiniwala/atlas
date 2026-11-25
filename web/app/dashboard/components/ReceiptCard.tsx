import type { Receipt } from "../types";
export default function ReceiptCard({ receipt }: { receipt?: Receipt }) {
  return (
    <div className="panel">
      <h2>Verification evidence</h2>
      {receipt ? (
        <>
          <span
            className={`badge ${receipt.verdict === "PASS" ? "good" : "bad"}`}
          >
            {receipt.verdict}
          </span>
          <p>{receipt.reason}</p>
          <p className="eyebrow">CANDIDATE TREE</p>
          <code className="wrap">{receipt.report.candidate_tree_oid}</code>
          {receipt.checks.map((c) => (
            <div key={c.name}>
              <h3>
                {c.name} / {c.status}
              </h3>
              <pre>{c.log || "No stdout/stderr captured."}</pre>
            </div>
          ))}
          <p className="fine">
            Landing is a separate explicit CLI action. A receipt cannot
            authorize a changed input, target, or policy.
          </p>
        </>
      ) : (
        <p>Select a verification run.</p>
      )}
    </div>
  );
}

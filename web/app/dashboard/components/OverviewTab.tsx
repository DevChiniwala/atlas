import ReceiptCard from "./ReceiptCard";
import type { State } from "../types";
export default function OverviewTab({
  state,
  selected,
  setSelected,
}: {
  state: State;
  selected: string;
  setSelected: (id: string) => void;
}) {
  const receipt =
    state.receipts.find((r) => r.id === selected) || state.receipts[0];
  return (
    <>
      <div className="stats">
        <div>
          <span>Receipts loaded</span>
          <strong>{state.receipts.length}</strong>
        </div>
        <div>
          <span>Failed checks</span>
          <strong>
            {state.receipts.filter((r) => r.verdict === "FAIL").length}
          </strong>
        </div>
        <div>
          <span>Active claims</span>
          <strong>
            {state.claims.filter((c) => c.state === "active").length}
          </strong>
        </div>
      </div>
      <div className="run-layout">
        <div className="panel">
          <h2>Integration results</h2>
          {state.receipts.map((r) => (
            <button
              className="receipt-row"
              key={r.id}
              onClick={() => setSelected(r.id)}
              aria-pressed={receipt?.id === r.id}
            >
              <span>
                <b>{r.report.classification}</b>
                <small>{r.id.slice(0, 24)}</small>
              </span>
              <span className={r.verdict === "PASS" ? "good" : "bad"}>
                {r.verdict}
              </span>
            </button>
          ))}
          {!state.receipts.length && (
            <p>
              No verification receipts yet. Run <code>atlas verify</code>.
            </p>
          )}
        </div>
        <ReceiptCard receipt={receipt} />
      </div>
    </>
  );
}

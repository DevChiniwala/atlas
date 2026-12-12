import ReceiptCard from './ReceiptCard';
import type { State } from '../types';
export default function OverviewTab({
  state,
  selected,
  setSelected,
  conflictsOnly = false,
}: {
  state: State;
  selected: string;
  setSelected: (id: string) => void;
  conflictsOnly?: boolean;
}) {
  const receipt = state.receipts.find((r) => r.id === selected) || state.receipts[0];
  return (
    <>
      {!conflictsOnly && (
        <div className="stats">
          <div>
            <span>Receipts loaded</span>
            <strong>{state.receipts.length}</strong>
          </div>
          <div>
            <span>Failed receipts</span>
            <strong>{state.receipts.filter((r) => r.verdict === 'FAIL').length}</strong>
          </div>
          <div>
            <span>Active claims</span>
            <strong>{state.claims.filter((c) => c.state === 'active').length}</strong>
          </div>
        </div>
      )}
      <div className="run-layout">
        <div className="panel">
          <h2>{conflictsOnly ? 'Blocked candidates' : 'Integration results'}</h2>
          <p className="atlas-result-hint">Choose a candidate to inspect its receipt.</p>
          {state.receipts.map((r) => (
            <button
              className="receipt-row"
              key={r.id}
              onClick={() => setSelected(r.id)}
              aria-pressed={receipt?.id === r.id}
            >
              <span>
                <b>
                  {r.report.classification === 'CONTRACT_BREAK'
                    ? 'Contract mismatch'
                    : r.report.classification === 'NO_DETECTED_CONFLICT'
                      ? 'No conflict detected'
                      : r.report.classification}
                </b>
                <small>{r.id.slice(0, 24)}</small>
              </span>
              <span className={r.verdict === 'PASS' ? 'good' : 'bad'}>{r.verdict}</span>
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

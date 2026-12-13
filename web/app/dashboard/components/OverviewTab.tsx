import ReceiptCard from './ReceiptCard';
import type { State } from '../types';
export default function OverviewTab({
  state,
  selected,
  setSelected,
  conflictsOnly = false,
  inspect,
}: {
  state: State;
  selected: string;
  setSelected: (id: string) => void;
  conflictsOnly?: boolean;
  inspect?: () => void;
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
            <span>Active claims loaded</span>
            <strong>
              {state.claims.filter((c) => c.state === 'active' && c.expires_ms > Date.now()).length}
            </strong>
          </div>
        </div>
      )}
      {state.receipts.length === 0 ? (
        <section className="panel atlas-empty">
          <h2>{conflictsOnly ? 'No failed receipts loaded' : 'No verification receipts yet'}</h2>
          <p>
            Choose two committed branches to see how they combine. Preflight leaves your checkout
            unchanged.
          </p>
          {inspect && (
            <button className="primary" type="button" onClick={inspect}>
              Inspect branches
            </button>
          )}
        </section>
      ) : (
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
                <span
                  className={
                    r.verdict === 'PASS'
                      ? 'good'
                      : r.verdict === 'FAIL'
                        ? 'bad'
                        : 'atlas-unverified'
                  }
                >
                  {r.verdict}
                </span>
              </button>
            ))}
          </div>
          <ReceiptCard receipt={receipt} />
        </div>
      )}
    </>
  );
}

import { useRef, useState } from 'react';
import ReceiptCard from './ReceiptCard';
import { Icon, Verdict } from './DashboardIcon';
import type { Receipt, State } from '../types';

function title(r: Receipt) {
  switch (r.report.classification) {
    case 'CONTRACT_BREAK':
      return 'Contract mismatch';
    case 'NO_DETECTED_CONFLICT':
      return 'No conflict detected';
    case 'TEXTUAL_CONFLICT':
      return 'Git merge conflict';
    case 'POTENTIAL_SEMANTIC_CONFLICT':
      return 'Potential conflict';
    case 'UNKNOWN':
      return 'Incomplete analysis';
    default:
      return r.report.classification;
  }
}
export default function OverviewTab({
  state,
  selected,
  setSelected,
  conflictsOnly = false,
  inspect,
  openReceipt,
}: {
  state: State;
  selected: string;
  setSelected: (id: string) => void;
  conflictsOnly?: boolean;
  inspect?: () => void;
  openReceipt?: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [verdict, setVerdict] = useState('');
  const evidence = useRef<HTMLDivElement>(null);
  const needle = query.trim().toLowerCase();
  const list = state.receipts.filter(
    (r) =>
      (!verdict || r.verdict === verdict) &&
      (!needle ||
        [
          title(r),
          r.id,
          r.verdict,
          r.report.classification,
          r.report.candidate_tree_oid,
          ...(r.report.refs ?? []),
          ...(r.report.input_shas ?? []),
        ].some((v) => v.toLowerCase().includes(needle))),
  );
  const receipt = list.find((r) => r.id === selected) ?? list[0];
  const select = (id: string) => {
    setSelected(id);
    if (window.matchMedia('(max-width: 960px)').matches)
      requestAnimationFrame(() => {
        evidence.current?.focus({ preventScroll: true });
        evidence.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
      });
  };
  if (!state.receipts.length)
    return (
      <section className="panel dash-start">
        <div className="dash-start-art" aria-hidden="true">
          <Icon name="branch" />
          <span />
          <Icon name="tree" />
        </div>
        <h2>{conflictsOnly ? 'No failed receipts loaded' : 'No verification receipts yet'}</h2>
        <p>
          Choose two committed branches to see how they combine. Preflight leaves your checkout
          unchanged.
        </p>
        {inspect && (
          <div className="dash-start-actions">
            <button className="primary" type="button" onClick={inspect}>
              Inspect branches <Icon name="arrow" />
            </button>
            <a href="/dashboard/?sample=1">
              Explore sample data <Icon name="up" />
            </a>
          </div>
        )}
      </section>
    );
  return (
    <div className="run-layout results-layout">
      <section className="panel receipt-browser" aria-label="Receipt history">
        <div className="atlas-panel-head">
          <h2>{conflictsOnly ? 'Blocked candidates' : 'Integration results'}</h2>
          <span className="count-total" role="status">
            {list.length} of {state.receipts.length}
          </span>
        </div>
        <div className="receipt-filters">
          <label>
            <Icon name="search" />
            <input
              type="search"
              aria-label="Search receipts"
              placeholder="Branch, ID or commit"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          {!conflictsOnly && (
            <select
              aria-label="Filter receipts by verdict"
              value={verdict}
              onChange={(e) => setVerdict(e.target.value)}
            >
              <option value="">All results</option>
              <option value="FAIL">Failed</option>
              <option value="PASS">Passed</option>
              <option value="NOT_VERIFIED">Unverified</option>
            </select>
          )}
        </div>
        <div className="result-rows">
          {list.map((r) => (
            <button
              type="button"
              className="receipt-row"
              key={r.id}
              onClick={() => select(r.id)}
              aria-pressed={receipt?.id === r.id}
            >
              <span>
                <b>{title(r)}</b>
                <small>{r.id}</small>
                {r.created_at && Number.isFinite(Date.parse(r.created_at)) && (
                  <time dateTime={r.created_at}>
                    {new Date(r.created_at).toLocaleString(undefined, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </time>
                )}
              </span>
              <Verdict value={r.verdict} />
            </button>
          ))}
          {!list.length && (
            <div className="dash-no-match">
              <p>No matching receipts.</p>
              <button
                type="button"
                className="theme"
                onClick={() => {
                  setQuery('');
                  setVerdict('');
                }}
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
        {inspect && (
          <button className="receipt-action" type="button" onClick={inspect}>
            <Icon name="branch" />
            Inspect branches
            <Icon name="arrow" />
          </button>
        )}
      </section>
      <div
        ref={evidence}
        className="result-inspector"
        tabIndex={-1}
        role="region"
        aria-label="Selected receipt"
      >
        {receipt ? (
          <ReceiptCard key={receipt.id} receipt={receipt} openReceipt={openReceipt} />
        ) : (
          <div className="panel dash-no-match">
            <Icon name="search" />
            <h2>No evidence selected</h2>
            <p>Change the search or verdict filter to see a receipt.</p>
          </div>
        )}
      </div>
    </div>
  );
}

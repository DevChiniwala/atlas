'use client';
import { useEffect, useState } from 'react';
import ReceiptLink from './ReceiptLink';
import { PageWindow, usePageWindow } from './PageWindow';

type Affected = { session_id: string; agent: string; branch_ref: string; symbols: string[] };
type Coverage = {
  receipt_id: string;
  changeset_id: string;
  symbol_count: number;
  edge_count: number;
};
type Section<T> = { rows: T[] } | { error: string };

const affectedRow = (r: Affected) =>
  !!r &&
  typeof r.session_id === 'string' &&
  typeof r.agent === 'string' &&
  typeof r.branch_ref === 'string' &&
  Array.isArray(r.symbols) &&
  r.symbols.every((name) => typeof name === 'string');
const coverageRow = (r: Coverage) =>
  !!r &&
  typeof r.changeset_id === 'string' &&
  typeof r.receipt_id === 'string' &&
  /^[a-zA-Z0-9_-]{1,128}$/.test(r.receipt_id) &&
  [r.symbol_count, r.edge_count].every((n) => Number.isSafeInteger(n) && n >= 0);

export default function GraphEvidence({
  token,
  path,
  name,
  openReceipt,
}: {
  token: string;
  path: string;
  name: string;
  openReceipt: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [revision, refresh] = useState(0);
  const [affected, setAffected] = useState<Section<Affected>>();
  const [coverage, setCoverage] = useState<Section<Coverage>>();
  const sessions = usePageWindow(affected && 'rows' in affected ? affected.rows : [], 5);
  const proofs = usePageWindow(coverage && 'rows' in coverage ? coverage.rows : [], 5);
  useEffect(() => {
    if (!open) return;
    const c = new AbortController();
    const query = new URLSearchParams({ path, name });
    async function read<T>(
      key: 'affected' | 'coverage',
      valid: (row: T) => boolean,
      set: (value: Section<T> | undefined) => void,
    ) {
      set(undefined);
      try {
        const r = await fetch(`/api/v1/graph/${key}?${query}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: AbortSignal.any([c.signal, AbortSignal.timeout(10000)]),
          cache: 'no-store',
        });
        if (!r.ok) throw Error(`Graph evidence returned ${r.status}`);
        const body = await r.json();
        const rows = body?.[key] === null ? [] : body?.[key];
        if (!Array.isArray(rows) || !rows.every(valid)) throw Error('Invalid graph evidence');
        if (!c.signal.aborted) set({ rows });
      } catch (e) {
        if (!c.signal.aborted)
          set({
            error:
              e instanceof Error &&
              !(e instanceof DOMException || e instanceof TypeError || e instanceof SyntaxError)
                ? e.message
                : 'Graph evidence unavailable',
          });
      }
    }
    void read('affected', affectedRow, setAffected);
    void read('coverage', coverageRow, setCoverage);
    return () => c.abort();
  }, [token, path, name, open, revision]);
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)} className="atlas-relationships">
      <summary>Affected sessions and verification coverage</summary>
      {open && (
        <>
          <h4>Active sessions using this contract</h4>
          {!affected ? (
            <p role="status">Loading sessions…</p>
          ) : 'error' in affected ? (
            <p role="alert">{affected.error}</p>
          ) : affected.rows.length ? (
            <>
              <PageWindow label="Matching sessions" range={sessions} />
              <ul>
                {sessions.items.map((row) => (
                  <li key={row.session_id}>
                    <strong>{row.agent}</strong>{' '}
                    <code>{row.branch_ref || 'No branch recorded'}</code>
                    <p>{row.symbols.join(', ')}</p>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>No matching active sessions recorded.</p>
          )}
          <h4>Historical passing receipts</h4>
          {!coverage ? (
            <p role="status">Loading coverage…</p>
          ) : 'error' in coverage ? (
            <p role="alert">{coverage.error}</p>
          ) : coverage.rows.length ? (
            <>
              <PageWindow label="Passing receipts" range={proofs} />
              <ul>
                {proofs.items.map((row) => (
                  <li key={row.changeset_id}>
                    <ReceiptLink id={row.receipt_id} openReceipt={openReceipt} />
                    <p>
                      Changeset totals · {row.symbol_count} symbols · {row.edge_count} links
                    </p>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>No matching passing receipt recorded.</p>
          )}
          <p>
            Matches use file and contract name across recorded versions. Check the receipt’s input
            commits before relying on earlier results.
          </p>
          <button
            type="button"
            className="theme"
            onClick={() => refresh((n) => n + 1)}
            disabled={!affected || !coverage}
          >
            Refresh evidence
          </button>
        </>
      )}
    </details>
  );
}

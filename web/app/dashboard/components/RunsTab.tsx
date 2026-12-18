import { useMemo, useState } from 'react';
import { PageWindow, usePageWindow } from './PageWindow';
import ReceiptLink from './ReceiptLink';
import SessionTimeline from './SessionTimeline';
import { activeClaims } from '../activeClaims';
import type { State, GraphView, GChangeset } from '../types';

export default function RunsTab({
  state,
  graph,
  openReceipt,
}: {
  state: State;
  graph?: GraphView;
  openReceipt: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const claims = usePageWindow(activeClaims(state), 6);
  const sessions = graph?.sessions ?? [];
  const bySession = useMemo(() => {
    const index = new Map<string, GChangeset[]>();
    for (const change of graph?.changesets ?? []) {
      const group = index.get(change.session_id);
      if (group) group.push(change);
      else index.set(change.session_id, [change]);
    }
    return index;
  }, [graph?.changesets]);
  const needle = query.trim().toLowerCase();
  const filtered = needle
    ? sessions.filter(
        (s) =>
          [s.agent, s.branch_ref, s.id].some((text) => text.toLowerCase().includes(needle)) ||
          bySession
            .get(s.id)
            ?.some((c) =>
              [c.receipt_id, c.head_sha, c.candidate_sha].some((text) =>
                text?.toLowerCase().includes(needle),
              ),
            ),
      )
    : sessions;
  const range = usePageWindow([...filtered].reverse(), 10);
  return (
    <div className="atlas-runs-layout">
      <SessionTimeline
        sessions={sessions}
        changesets={graph?.changesets ?? []}
        receipts={state.receipts}
        openReceipt={openReceipt}
      />
      <section className="panel atlas-claims" aria-label="Active claims">
        <div className="atlas-panel-head">
          <h2>Active claims</h2>
          <span>{claims.total}</span>
        </div>
        {claims.total ? (
          <>
            <p>These local claims are advisory. Each epoch identifies a lease on a scope.</p>
            <PageWindow label="Claims" range={claims} />
            <ul>
              {claims.items.map((claim) => (
                <li key={JSON.stringify([claim.scope, claim.agent, claim.epoch])}>
                  <code>{claim.scope}</code>
                  <span>
                    {claim.agent} · Epoch {claim.epoch}
                  </span>
                  <time dateTime={new Date(claim.expires_ms).toISOString()}>
                    Expires {new Date(claim.expires_ms).toLocaleString()}
                  </time>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>No unexpired claims in this ledger.</p>
        )}
      </section>
      <section className="panel atlas-sessions">
        <div className="atlas-panel-head">
          <h2>Recorded sessions</h2>
          <span>{sessions.length}</span>
        </div>
        <p>Expand a session for timestamps and associated changes.</p>
        {sessions.length > 0 && (
          <label className="atlas-runs-filter">
            Filter sessions
            <input
              type="search"
              value={query}
              placeholder="Agent, branch, commit or receipt"
              onChange={(e) => {
                setQuery(e.target.value);
                range.setPage(0);
              }}
            />
          </label>
        )}
        <PageWindow label="Sessions" range={range} />
        {sessions.length > 0 && range.total === 0 && (
          <p role="status">No sessions match this filter.</p>
        )}
        {range.items.map((session) => (
          <details key={session.id} className="atlas-session">
            <summary>
              <span>
                <strong>{session.agent}</strong>
                <code>{session.branch_ref || session.id}</code>
              </span>
              <span className="atlas-session-state">{session.status}</span>
            </summary>
            <div className="atlas-session-detail">
              <p>
                Started {session.started_at}.{' '}
                {session.ended_at ? `Ended ${session.ended_at}.` : 'No end recorded.'}
              </p>
              {bySession.get(session.id)?.map((c) => (
                <dl key={c.id}>
                  <dt>Base commit</dt>
                  <dd className="wrap">{c.base_sha}</dd>
                  <dt>Head commit</dt>
                  <dd className="wrap">{c.head_sha}</dd>
                  <dt>Receipt ID</dt>
                  <dd>
                    <ReceiptLink id={c.receipt_id} openReceipt={openReceipt} />
                  </dd>
                </dl>
              ))}
            </div>
          </details>
        ))}
        {!sessions.length && <p className="atlas-empty">No sessions loaded.</p>}
      </section>
      <section className="panel atlas-events">
        <div className="atlas-panel-head">
          <h2>Event ledger</h2>
          <span>{state.events.length}</span>
        </div>
        {state.events.length ? (
          state.events.map((e) => (
            <div className="event" key={e.sequence}>
              <code>#{e.sequence}</code>
              <b>{e.type}</b>
              <time>{e.recorded_at}</time>
            </div>
          ))
        ) : (
          <p className="atlas-empty">No events in this view.</p>
        )}
        <p>Only the most recent ledger entries appear here.</p>
      </section>
    </div>
  );
}

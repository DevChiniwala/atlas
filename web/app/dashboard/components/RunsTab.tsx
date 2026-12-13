import { useMemo, useState } from 'react';
import { PageWindow, usePageWindow } from './PageWindow';
import ReceiptLink from './ReceiptLink';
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

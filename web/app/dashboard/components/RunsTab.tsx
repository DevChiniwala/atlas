import { useMemo } from 'react';
import type { State, GraphView, GChangeset } from '../types';

export default function RunsTab({ state, graph }: { state: State; graph?: GraphView }) {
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
  return (
    <div className="atlas-runs-layout">
      <section className="panel atlas-sessions">
        <div className="atlas-panel-head">
          <h2>Recorded sessions</h2>
          <span>{sessions.length}</span>
        </div>
        <p>Expand a session for timestamps and associated changes.</p>
        {sessions.map((session) => (
          <details key={session.id} className="atlas-session">
            <summary>
              <span>
                <strong>{session.agent}</strong>
                <code>{session.branch_ref}</code>
              </span>
              <span className="atlas-session-state">{session.status}</span>
            </summary>
            <div className="atlas-session-detail">
              <p>
                Started: {session.started_at}. Ended: {session.ended_at || 'not recorded'}.
              </p>
              {bySession.get(session.id)?.map((c) => (
                <dl key={c.id}>
                  <dt>Base commit</dt>
                  <dd className="wrap">{c.base_sha}</dd>
                  <dt>Head commit</dt>
                  <dd className="wrap">{c.head_sha}</dd>
                  <dt>Receipt ID</dt>
                  <dd>{c.receipt_id || 'No receipt recorded'}</dd>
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

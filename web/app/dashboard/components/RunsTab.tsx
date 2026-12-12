import type { State, GraphView } from '../types';

export default function RunsTab({ state, graph }: { state: State; graph?: GraphView }) {
  const sessions = graph?.sessions ?? [];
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
              {(graph?.changesets || [])
                .filter((c) => c.session_id === session.id)
                .map((c) => (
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
        <p>This is a bounded ledger view, not a complete audit export.</p>
      </section>
    </div>
  );
}

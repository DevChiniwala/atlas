import type { State, GraphView } from "../types";
export default function RunsTab({
  state,
  graph,
}: {
  state: State;
  graph?: GraphView;
}) {
  return (
    <div className="panel">
      <h2>Recorded sessions</h2>
      <p>
        This view shows the bounded local projection, not a complete audit
        export.
      </p>
      {(graph?.sessions || []).map((session) => (
        <details key={session.id}>
          <summary>
            {session.agent} / {session.branch_ref} / {session.status}
          </summary>
          <p>
            Started: {session.started_at}. Ended:{" "}
            {session.ended_at || "not recorded"}.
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
                <dd>{c.receipt_id || "No receipt recorded"}</dd>
              </dl>
            ))}
        </details>
      ))}
      {!graph?.sessions?.length && <p>No sessions loaded.</p>}
      <h2>Event ledger</h2>
      {state.events.length ? (
        state.events.map((e) => (
          <div className="event" key={e.sequence}>
            <code>#{e.sequence}</code>
            <b>{e.type}</b>
            <time>{e.recorded_at}</time>
          </div>
        ))
      ) : (
        <p>
          No events in this view. Fixture mode does not invent agent sessions.
        </p>
      )}
    </div>
  );
}

import type { State } from "../types";
export default function RunsTab({ state }: { state: State }) {
  return (
    <div className="panel">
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

import type { State } from "../types";
export default function SettingsTab({ state }: { state: State }) {
  return (
    <div className="panel">
      <h2>Execution and privacy</h2>
      <dl>
        <dt>Session capture</dt>
        <dd>Disabled by default</dd>
        <dt>Remote enrichment</dt>
        <dd>Optional standalone connector; no automatic calls</dd>
        <dt>Verification approval</dt>
        <dd>Local CLI policy approval required</dd>
        <dt>Dashboard access</dt>
        <dd>Loopback, bearer token; verification requires explicit approval</dd>
        <dt>Claims</dt>
        <dd>Local advisory leases; not distributed locks</dd>
      </dl>
      <h3>Tasks</h3>
      {state.tasks.length ? (
        state.tasks.map((t) => (
          <p key={t.id}>
            {t.title} · {t.status}
          </p>
        ))
      ) : (
        <p>No registered tasks.</p>
      )}
    </div>
  );
}

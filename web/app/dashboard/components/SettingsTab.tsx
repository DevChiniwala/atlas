import type { State } from '../types';
import PolicySandbox from './PolicySandbox';

const constraints = [
  [
    'Session capture',
    'Disabled by default',
    'An agent session is not recorded unless capture is enabled.',
  ],
  ['Remote context', 'Opt-in', 'The optional connector does not run automatically.'],
  ['Claims', 'Advisory', 'Local leases help coordinate agents. They are not distributed locks.'],
] as const;

export default function SettingsTab({ state, live }: { state: State; live: boolean }) {
  return (
    <>
      <div className="atlas-settings-layout">
        <section className="panel atlas-policy-preview">
          <div className="atlas-panel-head">
            <h2>Verification controls</h2>
            <span>{live ? 'Local ledger' : 'Read-only example'}</span>
          </div>
          <p>What must be true before a candidate can land through ATLAS:</p>
          <ol>
            <li>
              <strong>Approve a local policy</strong>
              <p>
                Review the required checks and execution image in <code>.atlas/config.json</code>.
              </p>
            </li>
            <li>
              <strong>Verify the exact candidate</strong>
              <p>
                A required check that fails, is skipped, or times out cannot produce a passing
                receipt.
              </p>
            </li>
            <li>
              <strong>Confirm landing separately</strong>
              <p>A changed tree, policy, or target requires a new verification.</p>
            </li>
          </ol>
          <a className="policy-doc-link" href="/docs/security/">
            Read the verification policy guide
          </a>
        </section>
        <section className="panel atlas-privacy">
          <h2>Execution and privacy</h2>
          {live && (
            <>
              <h3>Repository folder</h3>
              <code className="workspace-path">{state.repository.root}</code>
            </>
          )}
          <dl>
            {constraints.map(([name, value, details]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>
                  <strong>{value}</strong>
                  <p>{details}</p>
                </dd>
              </div>
            ))}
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
        </section>
      </div>
      {!live && <PolicySandbox />}
    </>
  );
}

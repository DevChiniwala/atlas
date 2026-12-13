'use client';
import { useEffect, useState } from 'react';
import LiveChecks from './components/LiveChecks';
import PolicyView from './components/PolicyView';
import OverviewTab from './components/OverviewTab';
import RunsTab from './components/RunsTab';
import SettingsTab from './components/SettingsTab';
import Sidebar from './components/Sidebar';
import GraphTab from './components/GraphTab';
import WorkspaceRail from './components/WorkspaceRail';
import { sampleReceipt, useConnection, useLocalLedger } from './useLocalLedger';
const descriptions: Record<string, string> = {
  Overview: 'Recent integration results and the evidence behind each decision.',
  Runs: 'Inspect recorded agent sessions and changes to the local ledger.',
  Conflicts: 'Find incompatible changes and inspect why a candidate was blocked.',
  Graph: 'Trace the contracts and dependencies affected by a change.',
  Verification: 'Inspect receipts tied to specific candidate trees.',
  Settings: 'Review the scope and behavior of this workspace.',
};
export default function Dashboard() {
  const connection = useConnection();
  // Never put the credential into a key. A fresh workspace discards prior
  // requests, approvals, job state and cached projections in one render.
  return <Workspace key={connection.revision} {...connection} />;
}

function Workspace({
  token,
  disconnect,
  initialized,
  localConnectionAllowed,
  canResume,
}: ReturnType<typeof useConnection>) {
  const [lookup, setLookup] = useState(0);
  const [tab, setTab] = useState('Overview'),
    [selected, setSelected] = useState('');
  const { state: ledger, graph } = useLocalLedger(token);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const receipt = params.get('receipt');
    if (receipt) {
      setTab('Verification');
      if (sampleReceipt(receipt)) setSelected(receipt);
    } else {
      const view = params.get('view');
      if (view === 'Graph' || view === 'Settings') setTab(view);
    }
  }, []);
  const state = ledger.data,
    live = !!token,
    loading = !initialized || (live && !ledger.ready);
  function openReceipt(id: string) {
    // Stay in the current tab so a running job continues without a second submission.
    // A sample receipt is resolved locally and must never start an API request.
    const sample = sampleReceipt(id);
    if ((live && sample) || (!live && !sample)) return;
    const url = new URL(location.href);
    url.searchParams.set('receipt', id);
    history.replaceState(null, '', url.pathname + url.search);
    if (live) setLookup((n) => n + 1);
    else setSelected(id);
    setTab('Verification');
  }
  return (
    <div className="dashboard atlas-workspace">
      <Sidebar tab={tab} setTab={setTab} />
      <main id="main">
        <div className="atlas-dash-heading">
          <div>
            <div className="atlas-dash-eyebrow">{live ? 'LOCAL LEDGER' : 'ATLAS WORKSPACE'}</div>
            <h1>{tab}</h1>
            <p>
              {live && tab === 'Verification'
                ? 'Review the branches and policy before running checks on the combined tree.'
                : descriptions[tab]}
            </p>
          </div>
          <div className="atlas-dash-location">
            <span className="atlas-mode-pill" data-error={!!ledger.error}>
              {!initialized
                ? 'Loading workspace'
                : !live
                  ? 'Sample workspace'
                  : ledger.error
                    ? 'Connection interrupted'
                    : loading
                      ? 'Connecting'
                      : 'Local connection'}
            </span>
            {!loading && <code>{state.repository.root.replace(/ — simulated display$/, '')}</code>}
          </div>
        </div>
        {initialized && !live && (
          <p className="notice atlas-demo-notice" role="note" aria-label="Sample workspace">
            <strong>Sample data</strong>
            <span>
              No live agent activity is shown.{' '}
              {canResume ? (
                <a href="/dashboard/">Return to local workspace</a>
              ) : (
                <>
                  {!localConnectionAllowed &&
                    'This public demo cannot connect to your repository. '}
                  Run <code>atlas open</code> in your repository and use the private local URL.
                </>
              )}
            </span>
          </p>
        )}
        {live && (
          <div className="notice atlas-refresh">
            <span>
              {ledger.refreshed ? (
                <>
                  Last ledger refresh{' '}
                  <time dateTime={ledger.refreshed} title={ledger.refreshed}>
                    {new Date(ledger.refreshed).toLocaleTimeString()}
                  </time>
                </>
              ) : (
                'Waiting for the first ledger refresh'
              )}
            </span>
            <button
              className="theme"
              onClick={() => {
                ledger.retry();
                graph.retry();
              }}
            >
              {ledger.error || graph.error ? 'Retry connection' : 'Refresh now'}
            </button>
            <button className="theme" onClick={disconnect}>
              Disconnect local API
            </button>
          </div>
        )}
        {ledger.error && (
          <p role="alert" className="notice bad">
            {ledger.error}. {ledger.ready && 'Previously loaded data may be stale. '}Retry the
            connection or open the private URL printed by <code>atlas open</code>.
          </p>
        )}
        {live && graph.error && ['Overview', 'Runs', 'Graph'].includes(tab) && (
          <p role="alert" className="notice bad">
            {graph.error}.{' '}
            {graph.ready
              ? 'Previously loaded graph data may be stale.'
              : 'Session and dependency data unavailable.'}
          </p>
        )}
        {loading ? (
          <p role="status">{ledger.error ? 'No live ledger loaded.' : 'Loading local ledger...'}</p>
        ) : (
          <>
            {tab === 'Overview' && (
              <WorkspaceRail
                state={state}
                graph={graph.ready || !live ? graph.data : undefined}
                setTab={setTab}
              />
            )}
            {live && (
              <LiveChecks
                key={state.repository.root}
                token={token}
                repository={state.repository.root}
                tab={tab}
                setTab={setTab}
                connected={!ledger.error}
                lookup={lookup}
              />
            )}
            {(tab === 'Overview' || (!live && tab === 'Verification')) && (
              <OverviewTab
                state={state}
                selected={selected}
                setSelected={setSelected}
                inspect={live ? () => setTab('Conflicts') : undefined}
              />
            )}
            {tab === 'Conflicts' && !live && (
              <OverviewTab
                state={{
                  ...state,
                  receipts: state.receipts.filter((r) => r.verdict === 'FAIL'),
                }}
                selected={selected}
                setSelected={setSelected}
                conflictsOnly
              />
            )}
            {tab === 'Runs' && (
              <RunsTab
                state={state}
                graph={graph.ready || !live ? graph.data : undefined}
                openReceipt={openReceipt}
              />
            )}
            {tab === 'Graph' && (
              <>
                {live && !graph.ready ? (
                  <p role="status">
                    {graph.error ? 'No live graph loaded.' : 'Loading local graph...'}
                  </p>
                ) : (
                  <GraphTab
                    graph={graph.data}
                    fixture={!live}
                    token={token}
                    openReceipt={openReceipt}
                  />
                )}
              </>
            )}
            {tab === 'Settings' && (
              <>
                <SettingsTab state={state} live={live} />
                {live && <PolicyView token={token} />}
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}

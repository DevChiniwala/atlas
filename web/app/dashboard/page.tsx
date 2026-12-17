'use client';
import { useCallback, useEffect, useState } from 'react';
import { Icon } from './components/DashboardIcon';
import CommandPalette from './components/CommandPalette';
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
  const [tab, showTab] = useState('Overview'),
    [selected, setSelected] = useState('');
  const setTab = useCallback((next: string) => {
    const url = new URL(location.href);
    // A sample link stays in sample mode even with a saved live session.
    if (sampleReceipt(url.searchParams.get('receipt'))) url.searchParams.set('sample', '1');
    if (next !== 'Verification') url.searchParams.delete('receipt');
    if (next === 'Overview') url.searchParams.delete('view');
    else url.searchParams.set('view', next);
    history.replaceState(history.state, '', url.pathname + url.search);
    showTab(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  const { state: ledger, graph } = useLocalLedger(token);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const receipt = params.get('receipt');
    if (receipt) {
      showTab('Verification');
      if (sampleReceipt(receipt)) setSelected(receipt);
    } else {
      const view = params.get('view');
      if (view && Object.hasOwn(descriptions, view)) showTab(view);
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
    url.searchParams.delete('view');
    url.searchParams.set('receipt', id);
    history.replaceState(null, '', url.pathname + url.search);
    if (live) setLookup((n) => n + 1);
    else setSelected(id);
    showTab('Verification');
    if (!live) window.scrollTo({ top: 0, behavior: 'instant' });
  }
  return (
    <div className="dashboard atlas-workspace">
      <Sidebar tab={tab} setTab={setTab} />
      <main id="main">
        <div className="dashboard-context">
          <div className="repo-crumb">
            <Icon name="folder" />
            <span className="atlas-dash-eyebrow">{live ? 'LOCAL LEDGER' : 'ATLAS WORKSPACE'}</span>
            {!loading && (
              <>
                <span aria-hidden="true">/</span>
                <code title={state.repository.root}>
                  <bdi dir="ltr">
                    {live
                      ? state.repository.root
                      : state.repository.root.replace(/ — simulated display$/, '')}
                  </bdi>
                </code>
              </>
            )}
          </div>
          <CommandPalette
            sections={Object.keys(descriptions)}
            receipts={loading ? [] : state.receipts}
            showSection={setTab}
            openReceipt={openReceipt}
          />
          <span
            className="atlas-mode-pill"
            data-error={!!ledger.error}
            data-live={live && !loading}
          >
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
        </div>
        <div className="atlas-dash-heading">
          <div>
            <h1>{tab}</h1>
            <p>
              {live && tab === 'Verification'
                ? 'Review the branches and policy before running checks on the combined tree.'
                : descriptions[tab]}
            </p>
          </div>
          {!loading &&
            tab === 'Overview' &&
            (live ? (
              <button
                type="button"
                className="primary dash-jump"
                onClick={() => setTab('Verification')}
              >
                <Icon name="claim" />
                Review checks <Icon name="arrow" />
              </button>
            ) : (
              <button type="button" className="primary dash-jump" onClick={() => setTab('Graph')}>
                <Icon name="graph" />
                Explore graph <Icon name="arrow" />
              </button>
            ))}
        </div>
        {initialized && !live && (
          <p className="notice atlas-demo-notice" role="note" aria-label="Sample workspace">
            <strong>
              <Icon name="info" />
              Sample data
            </strong>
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
              <Icon name="refresh" />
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
                key={tab}
                openReceipt={tab === 'Overview' ? openReceipt : undefined}
              />
            )}
            {tab === 'Conflicts' && (!live || state.receipts.some((r) => r.verdict === 'FAIL')) && (
              <OverviewTab
                state={{
                  ...state,
                  receipts: state.receipts.filter((r) => r.verdict === 'FAIL'),
                }}
                selected={selected}
                setSelected={setSelected}
                key="blocked"
                openReceipt={openReceipt}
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

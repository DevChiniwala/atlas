import type { GraphView, State } from '../types';

export default function WorkspaceRail({
  state,
  graph,
  setTab,
}: {
  state: State;
  graph?: GraphView;
  setTab: (tab: string) => void;
}) {
  const links = graph?.edges?.length ?? 0;
  const passed = state.receipts.filter((receipt) => receipt.verdict === 'PASS').length;
  const blocked = state.receipts.filter((receipt) => receipt.verdict === 'FAIL').length;
  const stops = [
    ['Agent runs', graph ? `${graph.sessions?.length ?? 0} recorded` : 'Graph not loaded', 'Runs'],
    [
      'Conflict evidence',
      blocked
        ? `${blocked} failed receipt${blocked === 1 ? '' : 's'}`
        : 'No failed receipts loaded',
      'Conflicts',
    ],
    [
      'Contract graph',
      graph ? `${links} recorded link${links === 1 ? '' : 's'}` : 'Evidence not loaded',
      'Graph',
    ],
    [
      'Verification',
      passed ? `${passed} passing receipt${passed === 1 ? '' : 's'}` : 'No passing receipts loaded',
      'Verification',
    ],
  ];
  return (
    <section className="panel workspace-rail" aria-label="Overview rail">
      <div className="atlas-panel-head">
        <h2>Follow the integration</h2>
        <span className="rail-mode">Ledger summary</span>
      </div>
      <div>
        {stops.map(([title, body, tab], i) => (
          <button key={tab} type="button" onClick={() => setTab(tab)}>
            <small>{String(i + 1).padStart(2, '0')}</small>
            <strong>{title}</strong>
            <span>{body}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

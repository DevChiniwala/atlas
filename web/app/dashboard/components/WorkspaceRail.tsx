import type { GraphView, State } from '../types';
import { Icon, type Mark } from './DashboardIcon';
import { activeClaims } from '../activeClaims';

export default function WorkspaceRail({
  state,
  graph,
  setTab,
}: {
  state: State;
  graph?: GraphView;
  setTab: (tab: string) => void;
}) {
  const active = activeClaims(state).length;
  const failed = state.receipts.filter((r) => r.verdict === 'FAIL').length;
  const metrics: [Mark, string, number | null, string, string][] = [
    ['runs', 'Agent runs', graph ? (graph.sessions?.length ?? 0) : null, 'Runs', 'recorded'],
    ['claim', 'Active claims', active, 'Runs', 'unexpired'],
    [
      'fail',
      'Conflict evidence',
      failed,
      'Conflicts',
      failed === 1 ? 'failed receipt' : 'failed receipts',
    ],
    [
      'graph',
      'Contract graph',
      graph ? (graph.edges?.length ?? 0) : null,
      'Graph',
      graph?.edges?.length === 1 ? 'dependency' : 'dependencies',
    ],
  ];
  return (
    <section className="stats dash-metrics" aria-label="Overview rail">
      {metrics.map(([mark, title, count, tab, note]) => (
        <div key={mark} data-alert={mark === 'fail' && !!count}>
          <button type="button" onClick={() => setTab(tab)}>
            <span className="metric-cap">
              <Icon name={mark} />
              {title}
              <Icon name="up" />
            </span>
            <span className="metric-data">
              <strong>{count ?? '—'}</strong>
              {count === null ? 'Not loaded' : note}
            </span>
          </button>
        </div>
      ))}
    </section>
  );
}

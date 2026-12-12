import { Logo, Theme } from '../../components';

const sections = [
  ['Overview', 'M3 3h5v5H3zM12 3h5v5h-5zM3 12h5v5H3zM12 12h5v5h-5z'],
  ['Runs', 'M4 5h12M4 10h8M4 15h10'],
  ['Conflicts', 'M10 3l7 13H3zM10 8v3m0 2v1'],
  [
    'Graph',
    'M6 6l8 4m-8 4l8-4M4 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M4 14a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  ],
  ['Verification', 'M10 2l6 3v5c0 3-3 6-6 8-3-2-6-5-6-8V5zM7 10l2 2 4-4'],
  ['Settings', 'M4 5h12M4 10h12M4 15h12M8 3v4m4 1v4m-3 1v4'],
] as const;

export default function Sidebar({ tab, setTab }: { tab: string; setTab: (tab: string) => void }) {
  return (
    <aside className="atlas-workspace-nav">
      <div className="atlas-workspace-brand">
        <Logo />
        <span>Workspace</span>
      </div>
      <nav aria-label="Dashboard sections">
        {sections.map(([t, path]) => (
          <button key={t} aria-current={tab === t ? 'page' : undefined} onClick={() => setTab(t)}>
            <svg aria-hidden="true" viewBox="0 0 20 20">
              <path d={path} />
            </svg>
            {t}
          </button>
        ))}
      </nav>
      <div className="aside-bottom">
        <a href="/demo/">Guided demo</a>
        <a href="/docs/">Documentation</a>
        <Theme />
      </div>
    </aside>
  );
}

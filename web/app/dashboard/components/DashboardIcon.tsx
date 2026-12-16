const shapes = {
  runs: 'M2 10h4l3-7 4 14 3-7h6',
  claim: 'M12 2 4 5v6c0 5 3 8 8 11 5-3 8-6 8-11V5zM9 12l2 2 4-5',
  fail: 'M12 3 2 21h20L12 3Zm0 6v5m0 3v.1',
  graph:
    'M4 8a3 3 0 1 0 0-6 3 3 0 1 0 0 6Zm0 14a3 3 0 1 0 0-6 3 3 0 1 0 0 6Zm16-7a3 3 0 1 0 0-6 3 3 0 1 0 0 6ZM7 6l10 5M7 18l10-5',
  up: 'M6 18 18 6M7 6h11v11',
  folder: 'M2 6a2 2 0 0 1 2-2h5l2.5 3H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM2 10h20',
  search: 'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM16 16l6 6',
  pass: 'm4 12 5 5L20 6',
  pause: 'M8 6v12M16 6v12',
  close: 'm6 6 12 12M18 6 6 18',
  branch:
    'M6 3v12m0 6a3 3 0 1 0 0-6 3 3 0 1 0 0 6ZM18 9a3 3 0 1 0 0-6 3 3 0 1 0 0 6ZM18 9c0 6-5 9-9 9',
  copy: 'M8 8h13v13H8zM4 16H3V3h13v1',
  down: 'M12 3v12M7 10l5 5 5-5M3 16v5h18v-5',
  info: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM12 11v5m0-9v.1',
  tree: 'M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h3',
  refresh: 'M21 4v6h-6M3 20v-6h6M4 9a8.5 8.5 0 0 1 16-1l1 2M3 14l1 2a8.5 8.5 0 0 0 16-1',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
};
export type Mark = keyof typeof shapes;
export function Icon({ name }: { name: Mark }) {
  return (
    <svg
      className="dash-icon"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={shapes[name]} />
    </svg>
  );
}
export function Verdict({ value }: { value: string }) {
  const good = value === 'PASS',
    failed = value === 'FAIL';
  return (
    <span className={`badge result-verdict ${good ? 'good' : failed ? 'bad' : 'atlas-unverified'}`}>
      <Icon name={good ? 'pass' : failed ? 'close' : 'pause'} />
      {value}
    </span>
  );
}

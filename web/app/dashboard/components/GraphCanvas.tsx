import { useEffect, useRef, useState } from 'react';
import { graphLayout } from '../graphLayout';
import type { GChangeset, GEdge, GSession, GSymbol, GStale } from '../types';
type Props = {
  sessions: GSession[];
  symbols: GSymbol[];
  edges: GEdge[];
  stale: GStale[];
  byChange: Map<string, GChangeset>;
  zoom: number;
  selected: string;
  select: (id: string) => void;
};

// Draw the relationship lines as one layer. Use native buttons for nodes so
// their labels wrap or truncate within the card and keyboard focus is visible.
export default function GraphCanvas({
  sessions,
  symbols,
  edges,
  stale,
  byChange,
  zoom,
  selected,
  select,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(246);
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const measure = () => setAvailable(element.clientWidth);
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, []);
  const { card, width, height, tiles, sessionsAt, symbolsAt, ownership, link } = graphLayout(
    sessions,
    symbols,
    byChange,
    available,
  );
  const style = ({ x, y }: { x: number; y: number }) => ({
    left: x * zoom,
    top: y * zoom,
    width: card * zoom,
    height: 70 * zoom,
    fontSize: 14 * zoom,
  });
  const staleContracts = new Set(
    stale.map((s) => JSON.stringify([s.contract_path, s.contract_name])),
  );
  return (
    <div
      ref={container}
      className="graph-scroll"
      tabIndex={0}
      role="region"
      aria-label="Scrollable contract graph"
    >
      <div
        className="graph-surface"
        role="group"
        aria-label="Contract dependencies"
        style={{ width: width * zoom, height: height * zoom }}
      >
        <svg
          width={width * zoom}
          height={height * zoom}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Recorded links. The table below lists the source, target and confidence for each dependency."
        >
          <defs>
            <marker
              id="graph-arrow"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" />
            </marker>
          </defs>
          {symbols.map((symbol) => {
            const change = byChange.get(symbol.changeset_id);
            const a = sessionsAt.get(change?.session_id || ''),
              b = symbolsAt.get(symbol.id);
            return a && b ? (
              <path
                key={`session-link:${symbol.id}`}
                d={ownership(a, b)}
                fill="none"
                stroke="currentColor"
                strokeDasharray="4 6"
                opacity=".45"
              >
                <title>Recorded session via changeset {change?.id}</title>
              </path>
            ) : null;
          })}

          {edges.map((e) => {
            const a = symbolsAt.get(e.from_symbol_id),
              b = symbolsAt.get(e.to_symbol_id);
            if (!a || !b) return null;
            return (
              <path
                key={e.id}
                d={link(a, b)}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                markerEnd="url(#graph-arrow)"
              >
                <title>
                  {e.edge_kind} / {e.confidence}
                </title>
              </path>
            );
          })}
        </svg>
        {tiles.map((tile) => {
          if (tile.kind === 'session') {
            const s = tile.data;
            const key = `session:${s.id}`;
            return (
              <button
                type="button"
                key={key}
                style={style(tile)}
                className="contract-node"
                aria-label={`Inspect agent session ${s.agent} ${s.id}`}
                title={s.branch_ref}
                aria-pressed={selected === key}
                onClick={() => select(key)}
              >
                <strong>{s.agent}</strong>
                <span>
                  {s.branch_ref.replace(/^refs\/heads\//, '') || 'Session'} · {s.status}
                </span>
              </button>
            );
          }
          const s = tile.data;
          const outdated = staleContracts.has(JSON.stringify([s.path, s.qualified_name]));
          return (
            <button
              type="button"
              key={s.id}
              style={style(tile)}
              className={`contract-node${outdated ? ' stale-node' : ''}`}
              title={`${s.snapshot} / ${s.kind} / ${s.path} / ${s.commit_sha || s.id}`}
              aria-label={`Inspect ${s.qualified_name} in ${s.path}${outdated ? ', stale decision' : ''}`}
              aria-pressed={selected === s.id}
              onClick={() => select(s.id)}
            >
              <strong>
                {outdated ? 'Stale · ' : ''}
                {s.qualified_name}
              </strong>
              <span>
                {s.commit_sha && s.commit_sha.length >= 7 ? s.commit_sha.slice(0, 7) + ' · ' : ''}
                {s.path}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

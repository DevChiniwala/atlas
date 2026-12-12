'use client';
import GraphEvidence from './GraphEvidence';
import ConfidenceKey from './ConfidenceKey';
import { useState } from 'react';
import type { GraphView } from '../types';
import './graph.css';

/** Render only recorded edges; proximity never implies a dependency. */
export default function GraphTab({
  graph,
  fixture,
  token,
}: {
  graph: GraphView;
  fixture: boolean;
  token?: string;
}) {
  const [selected, setSelected] = useState('');
  const [query, setQuery] = useState('');
  const [zoom, setZoom] = useState(1);
  const [confidence, setConfidence] = useState('');
  const symbols = graph.symbols || [],
    sessions = graph.sessions || [],
    allEdges = graph.edges || [];
  const edges = confidence
    ? allEdges.filter((edge) => (edge.confidence || 'unspecified') === confidence)
    : allEdges;
  const stale = graph.stale_decisions || [];
  const visible = symbols.filter((s) =>
    `${s.path} ${s.qualified_name}`.toLowerCase().includes(query.toLowerCase()),
  );
  const sessionHeight = Math.ceil(sessions.length / 3) * 110;
  const sessionPositions = new Map(
    sessions.map((s, i) => [s.id, { x: 40 + (i % 3) * 260, y: 30 + Math.floor(i / 3) * 110 }]),
  );
  const activeSession = sessions.find((s) => `session:${s.id}` === selected);
  const positions = new Map(
    visible.map((s, i) => [
      s.id,
      {
        x: 40 + (i % 3) * 260,
        y: sessionHeight + 50 + Math.floor(i / 3) * 120,
      },
    ]),
  );
  const active = symbols.find((s) => s.id === selected);
  const changeset = (graph.changesets || []).find((c) => c.id === active?.changeset_id);
  const session = sessions.find((s) => s.id === changeset?.session_id);
  const height = sessionHeight + Math.max(220, Math.ceil(visible.length / 3) * 120 + 50);
  return (
    <>
      <div className="stats graph-stats">
        {[
          ['Agent sessions', sessions.length],
          ['Contract symbols', symbols.length],
          ['Dependencies', allEdges.length],
          ['Stale decisions', stale.length],
        ].map(([name, count]) => (
          <div key={name}>
            <span>{name}</span>
            <strong>{count}</strong>
          </div>
        ))}
      </div>
      {stale.length > 0 && (
        <div className="notice bad" role="alert">
          {stale.length} decisions reference changed contracts. Re-verify affected branches.
        </div>
      )}
      <div className="panel">
        <h2>Contract dependency graph</h2>
        <p className="fine">
          Select a contract to inspect its recorded provenance. Arrows follow the ledger's
          source-to-target direction. Dashed lines link sessions through recorded changesets.
        </p>
        <ConfidenceKey edges={allEdges} selected={confidence} select={setConfidence} />
        <div className="graph-toolbar">
          <label>
            Filter contracts
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Symbol or file path"
            />
          </label>
          <button
            onClick={() => setZoom((z) => Math.max(0.75, z - 0.25))}
            disabled={zoom <= 0.75}
            aria-label="Zoom out"
          >
            −
          </button>
          <output aria-label="Graph zoom">{Math.round(zoom * 100)}%</output>
          <button
            onClick={() => setZoom((z) => Math.min(2, z + 0.25))}
            disabled={zoom >= 2}
            aria-label="Zoom in"
          >
            +
          </button>
          <button
            onClick={() => {
              setZoom(1);
              setQuery('');
              setConfidence('');
            }}
          >
            Reset view
          </button>
        </div>
        {!visible.length && symbols.length > 0 && (
          <p role="status">No contracts match this filter.</p>
        )}
        {visible.length || sessions.length ? (
          <div
            className="graph-scroll"
            tabIndex={0}
            role="region"
            aria-label="Scrollable contract graph"
          >
            <svg
              width={800 * zoom}
              height={height * zoom}
              viewBox={`0 0 800 ${height}`}
              role="group"
              aria-label="Contract dependencies"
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
              {visible.map((symbol) => {
                const change = (graph.changesets || []).find((c) => c.id === symbol.changeset_id);
                const a = sessionPositions.get(change?.session_id || ''),
                  b = positions.get(symbol.id);
                return a && b ? (
                  <path
                    key={`session-link:${symbol.id}`}
                    d={`M ${a.x + 110} ${a.y + 70} L ${b.x + 110} ${b.y}`}
                    fill="none"
                    stroke="currentColor"
                    strokeDasharray="4 6"
                    opacity=".45"
                  >
                    <title>Recorded session via changeset {change?.id}</title>
                  </path>
                ) : null;
              })}
              {sessions.map((session) => {
                const pos = sessionPositions.get(session.id)!;
                return (
                  <g
                    key={session.id}
                    transform={`translate(${pos.x},${pos.y})`}
                    role="button"
                    tabIndex={0}
                    aria-label={`Inspect agent session ${session.agent} ${session.id}`}
                    aria-pressed={selected === `session:${session.id}`}
                    className="contract-node"
                    onClick={() => setSelected(`session:${session.id}`)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelected(`session:${session.id}`);
                      }
                    }}
                  >
                    <rect width="220" height="70" rx="10" />
                    <text x="12" y="25">
                      {session.agent.slice(0, 25)}
                    </text>
                    <text x="12" y="47" className="node-path">
                      Session / {session.status}
                    </text>
                  </g>
                );
              })}
              {edges.map((e) => {
                const a = positions.get(e.from_symbol_id),
                  b = positions.get(e.to_symbol_id);
                if (!a || !b) return null;
                return (
                  <path
                    key={e.id}
                    d={`M ${a.x + 110} ${a.y + 70} C ${a.x + 110} ${a.y + 105}, ${b.x + 110} ${b.y + 105}, ${b.x + 110} ${b.y + 70}`}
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
              {visible.map((s) => {
                const pos = positions.get(s.id)!;
                const isStale = stale.some(
                  (d) => d.contract_path === s.path && d.contract_name === s.qualified_name,
                );
                return (
                  <g
                    key={s.id}
                    transform={`translate(${pos.x},${pos.y})`}
                    role="button"
                    tabIndex={0}
                    aria-label={`Inspect ${s.qualified_name} in ${s.path}`}
                    aria-pressed={selected === s.id}
                    className={`contract-node ${isStale ? 'stale-node' : ''}`}
                    onClick={() => setSelected(s.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelected(s.id);
                      }
                    }}
                  >
                    <rect width="220" height="70" rx="10" />
                    <text x="12" y="25">
                      {s.qualified_name.length > 25
                        ? s.qualified_name.slice(0, 22) + '...'
                        : s.qualified_name}
                    </text>
                    <text x="12" y="47" className="node-path">
                      {s.path.length > 29 ? '...' + s.path.slice(-26) : s.path}
                    </text>
                    <title>
                      {s.snapshot} / {s.kind}
                      {isStale ? ' / STALE DECISION' : ''}
                    </title>
                  </g>
                );
              })}
            </svg>
          </div>
        ) : (
          <p role="status">
            {symbols.length
              ? 'No contracts match this filter.'
              : 'No contract graph recorded. Run atlas verify to collect evidence.'}
          </p>
        )}
      </div>
      <details className="panel graph-table">
        <summary>Accessible graph table and provenance</summary>
        <div className="graph-scroll">
          <table>
            <caption>Recorded symbol dependencies; no inferred links</caption>
            <thead>
              <tr>
                <th scope="col">Source</th>
                <th scope="col">Relationship</th>
                <th scope="col">Target</th>
                <th scope="col">Evidence</th>
              </tr>
            </thead>
            <tbody>
              {edges.map((edge) => {
                const from = symbols.find((s) => s.id === edge.from_symbol_id),
                  to = symbols.find((s) => s.id === edge.to_symbol_id);
                return (
                  <tr key={edge.id}>
                    <td>{from ? `${from.path}: ${from.qualified_name}` : edge.from_symbol_id}</td>
                    <td>{edge.edge_kind}</td>
                    <td>{to ? `${to.path}: ${to.qualified_name}` : edge.to_symbol_id}</td>
                    <td>{edge.confidence}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <h3>Contract inventory</h3>
        <ul>
          {symbols.map((symbol) => (
            <li key={symbol.id}>
              <button className="theme" onClick={() => setSelected(symbol.id)}>
                {symbol.qualified_name} / {symbol.path} / {symbol.snapshot}
              </button>
            </li>
          ))}
        </ul>
      </details>
      <div className="run-layout">
        <div className="panel" aria-live="polite">
          <h2>Contract inspector</h2>
          {activeSession ? (
            <>
              <h3>{activeSession.agent}</h3>
              <dl>
                <dt>Branch</dt>
                <dd className="wrap">{activeSession.branch_ref}</dd>
                <dt>Status</dt>
                <dd>{activeSession.status}</dd>
                <dt>Started</dt>
                <dd>{activeSession.started_at}</dd>
              </dl>
            </>
          ) : active ? (
            <>
              <h3>{active.qualified_name}</h3>
              {token && (
                <GraphEvidence
                  key={active.id}
                  token={token}
                  path={active.path}
                  name={active.qualified_name}
                />
              )}
              <dl>
                <dt>Source</dt>
                <dd>
                  {active.path}:{active.source_line || 'unknown'}
                </dd>
                <dt>Snapshot</dt>
                <dd>{active.snapshot}</dd>
                <dt>Signature hash</dt>
                <dd className="wrap">
                  <code>{active.signature_hash}</code>
                </dd>
                <dt>Recorded session</dt>
                <dd>
                  {session
                    ? `${session.agent} / ${session.branch_ref}`
                    : 'No linked session recorded'}
                </dd>
                <dt>Receipt</dt>
                <dd>{changeset?.receipt_id || 'No linked receipt recorded'}</dd>
              </dl>
            </>
          ) : (
            <p>Select a graph node using the pointer or keyboard.</p>
          )}
        </div>
        <div className="panel">
          <h2>Agent sessions</h2>
          {sessions.length ? (
            sessions.map((s) => (
              <div className="event" key={s.id}>
                <b>{s.agent}</b>
                <code>{s.branch_ref}</code>
                <span>{s.status}</span>
              </div>
            ))
          ) : (
            <p>No sessions recorded.</p>
          )}
          <h3>Verification decisions</h3>
          {(graph.decisions || []).map((d) => (
            <div key={d.id} className="event">
              <b>{d.contract_name}</b>
              <span>{d.assessment}</span>
              {(d.superseded_by || stale.some((s) => s.decision_id === d.id)) && (
                <strong className="bad">STALE</strong>
              )}
              <p>{d.reason}</p>
            </div>
          ))}
        </div>
      </div>
      {fixture && (
        <p className="fine">
          Fixture graph. No live agent activity; launch atlas open for your local ledger.
        </p>
      )}
    </>
  );
}

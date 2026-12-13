'use client';
import GraphCanvas from './GraphCanvas';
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
  const bySymbol = new Map(symbols.map((symbol) => [symbol.id, symbol]));
  const byChange = new Map((graph.changesets || []).map((change) => [change.id, change]));
  const edges = confidence
    ? allEdges.filter((edge) => (edge.confidence || 'unspecified') === confidence)
    : allEdges;
  const stale = graph.stale_decisions || [];
  const bySession = new Map(sessions.map((s) => [s.id, s]));
  const staleIds = new Set(stale.map((d) => d.decision_id));
  const needle = query.trim().toLowerCase();
  const visible = needle
    ? symbols.filter((s) => {
        const change = byChange.get(s.changeset_id),
          owner = change && bySession.get(change.session_id);
        return [s.path, s.qualified_name, s.commit_sha, owner?.agent, owner?.branch_ref].some(
          (field) => field?.toLowerCase().includes(needle),
        );
      })
    : symbols;
  const activeSession = sessions.find((s) => `session:${s.id}` === selected);
  const active = bySymbol.get(selected);
  const changeset = active ? byChange.get(active.changeset_id) : undefined;
  const session = changeset ? bySession.get(changeset.session_id) : undefined;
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
              onChange={(e) => {
                setQuery(e.target.value);
                setSelected('');
              }}
              placeholder="Symbol, file, agent, branch or snapshot ID"
            />
          </label>
          <button
            onClick={() => setZoom((z) => Math.max(0.75, z - 0.25))}
            disabled={zoom <= 0.75}
            aria-label="Zoom out"
          >
            Zoom out
          </button>
          <output aria-label="Graph zoom">{Math.round(zoom * 100)}%</output>
          <button
            onClick={() => setZoom((z) => Math.min(2, z + 0.25))}
            disabled={zoom >= 2}
            aria-label="Zoom in"
          >
            Zoom in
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
        {!visible.length && symbols.length > 0 && sessions.length > 0 && (
          <p role="status">No contracts match this filter.</p>
        )}
        {visible.length || sessions.length ? (
          <GraphCanvas
            sessions={sessions}
            symbols={visible}
            edges={edges}
            stale={stale}
            byChange={byChange}
            zoom={zoom}
            selected={selected}
            select={setSelected}
          />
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
            <caption>
              Recorded dependencies for the selected confidence. The text filter changes the diagram
              only.
            </caption>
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
                const from = bySymbol.get(edge.from_symbol_id),
                  to = bySymbol.get(edge.to_symbol_id);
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
                {active.commit_sha && (
                  <>
                    <dt>Snapshot ID</dt>
                    <dd className="wrap">
                      <code>{active.commit_sha}</code>
                    </dd>
                  </>
                )}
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
              {(d.superseded_by || staleIds.has(d.id)) && <strong className="bad">STALE</strong>}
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

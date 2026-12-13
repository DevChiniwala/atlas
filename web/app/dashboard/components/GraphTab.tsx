'use client';
import GraphCanvas from './GraphCanvas';
import GraphTable from './GraphTable';
import ReceiptLink from './ReceiptLink';
import { PageWindow, usePageWindow } from './PageWindow';
import GraphEvidence from './GraphEvidence';
import ConfidenceKey from './ConfidenceKey';
import { useMemo, useState } from 'react';
import type { GraphView } from '../types';
import './graph.css';

/** Render only recorded edges; proximity never implies a dependency. */
export default function GraphTab({
  graph,
  fixture,
  token,
  openReceipt,
}: {
  graph: GraphView;
  fixture: boolean;
  token?: string;
  openReceipt: (id: string) => void;
}) {
  const [selected, setSelected] = useState('');
  const [query, setQuery] = useState('');
  const [zoom, setZoom] = useState(1);
  const [confidence, setConfidence] = useState('');
  const { symbols, sessions, allEdges, bySymbol, byChange, bySession } = useMemo(() => {
    const sessions = graph.sessions ?? [],
      changes = graph.changesets ?? [];
    const byChange = new Map(changes.map((c) => [c.id, c]));
    const order = new Map(changes.map((c, i) => [c.id, i]));
    const symbols = [...(graph.symbols ?? [])];
    // Keep snapshots of each changeset together. A symbol's name alone can
    // repeat across many commits. The API orders changesets by creation time.
    if (symbols.length > 6)
      symbols.sort(
        (a, b) =>
          (order.get(b.changeset_id) ?? -1) - (order.get(a.changeset_id) ?? -1) ||
          a.snapshot.localeCompare(b.snapshot),
      );
    return {
      symbols,
      sessions,
      allEdges: graph.edges ?? [],
      byChange,
      bySession: new Map(sessions.map((s) => [s.id, s])),
      bySymbol: new Map(symbols.map((s) => [s.id, s])),
    };
  }, [graph]);
  const edges = confidence
    ? allEdges.filter((edge) => (edge.confidence || 'unspecified') === confidence)
    : allEdges;
  const stale = graph.stale_decisions || [];
  const staleIds = new Set(stale.map((d) => d.decision_id));
  const needle = query.trim().toLowerCase();
  const visible = needle
    ? symbols.filter((s) => {
        const change = byChange.get(s.changeset_id),
          owner = change && bySession.get(change.session_id);
        return [
          s.path,
          s.qualified_name,
          s.commit_sha,
          owner?.agent,
          owner?.branch_ref,
          change?.receipt_id,
        ].some((field) => field?.toLowerCase().includes(needle));
      })
    : symbols;
  const contracts = usePageWindow(visible, 6);
  const sessionList = usePageWindow([...sessions].reverse(), 8);
  const decisions = usePageWindow([...(graph.decisions || [])].reverse(), 8);
  const drawn = new Set(contracts.items.map((s) => s.id));
  const ownerIDs = new Set(contracts.items.map((s) => byChange.get(s.changeset_id)?.session_id));
  const drawnSessions = sessions.filter((s) => ownerIDs.has(s.id));
  const drawnEdges = edges.filter((e) => drawn.has(e.from_symbol_id) && drawn.has(e.to_symbol_id));
  function selectSymbol(id: string) {
    let index = visible.findIndex((s) => s.id === id);
    if (index === -1) {
      index = symbols.findIndex((s) => s.id === id);
      if (index === -1) return;
      setQuery('');
    }
    contracts.setPage(Math.floor(index / 6));
    setSelected(id);
  }
  const activeSession = sessions.find((s) => `session:${s.id}` === selected);
  const active = bySymbol.get(selected);
  const related = usePageWindow(
    active
      ? edges.filter((e) => e.from_symbol_id === active.id || e.to_symbol_id === active.id)
      : [],
    5,
  );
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
        <ConfidenceKey
          edges={allEdges}
          selected={confidence}
          select={(v) => {
            setConfidence(v);
            related.setPage(0);
          }}
        />
        <div className="graph-toolbar">
          <label>
            Filter contracts
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                contracts.setPage(0);
                setSelected('');
              }}
              placeholder="Search the graph"
              title="Search by symbol, file, agent, branch, commit or receipt"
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
              contracts.setPage(0);
              setSelected('');
              setQuery('');
              setConfidence('');
            }}
          >
            Reset view
          </button>
        </div>
        <PageWindow label="Contracts" range={contracts} onChange={() => setSelected('')} />
        {drawnEdges.length !== edges.length && (
          <p className="fine">
            Showing {drawnEdges.length} of {edges.length} links in this view. Select a contract to
            follow links across pages or open the full dependency table.
          </p>
        )}
        {contracts.items.length ? (
          <GraphCanvas
            key={contracts.page}
            sessions={drawnSessions}
            symbols={contracts.items}
            edges={drawnEdges}
            stale={stale}
            byChange={byChange}
            zoom={zoom}
            selected={selected}
            select={(id) => {
              setSelected(id);
              related.setPage(0);
            }}
          />
        ) : (
          <p role="status">
            {symbols.length
              ? 'No contracts match this filter.'
              : 'No contract graph recorded. Run atlas verify to collect evidence.'}
          </p>
        )}
      </div>
      <GraphTable
        key={confidence}
        edges={edges}
        bySymbol={bySymbol}
        symbols={symbols}
        inspect={(id) => {
          selectSymbol(id);
          related.setPage(0);
        }}
      />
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
                  openReceipt={openReceipt}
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
                <dd>
                  <ReceiptLink id={changeset?.receipt_id} openReceipt={openReceipt} />
                </dd>
              </dl>
              {related.total > 0 && (
                <>
                  <h3>Linked contracts</h3>
                  <PageWindow label="Related links" range={related} />
                  {related.items.map((edge) => {
                    const source = edge.from_symbol_id === active.id;
                    const other = bySymbol.get(source ? edge.to_symbol_id : edge.from_symbol_id);
                    return other ? (
                      <div key={edge.id} className="graph-related">
                        <span>
                          {source ? 'Uses' : 'Used by'} · {edge.confidence}
                        </span>
                        <button
                          className="theme"
                          type="button"
                          onClick={() => {
                            selectSymbol(other.id);
                            related.setPage(0);
                          }}
                        >
                          {other.qualified_name} / {other.path} / {other.snapshot}
                        </button>
                      </div>
                    ) : (
                      <p key={edge.id}>The linked contract is unavailable.</p>
                    );
                  })}
                </>
              )}
            </>
          ) : (
            <p>Select a graph node using the pointer or keyboard.</p>
          )}
        </div>
        <div className="panel">
          <h2>Agent sessions</h2>
          <PageWindow label="Recorded sessions" range={sessionList} />
          {sessions.length ? (
            sessionList.items.map((s) => (
              <div className="event" key={s.id}>
                <b>{s.agent}</b>
                <code>{s.branch_ref || s.id}</code>
                <span>{s.status}</span>
              </div>
            ))
          ) : (
            <p>No sessions recorded.</p>
          )}
          <h3>Verification decisions</h3>
          <PageWindow label="Decisions" range={decisions} />
          {!decisions.total && <p>No decisions recorded.</p>}
          {decisions.items.map((d) => (
            <div key={d.id} className="event">
              <b>{d.contract_name}</b>
              <span>{d.assessment}</span>
              {(d.superseded_by || staleIds.has(d.id)) && <strong className="bad">STALE</strong>}
              <p>{d.reason}</p>
              <ReceiptLink id={d.receipt_id} openReceipt={openReceipt} />
            </div>
          ))}
        </div>
      </div>
      {fixture && <p className="fine">Sample graph. Launch atlas open to see your local ledger.</p>}
    </>
  );
}

'use client';
import { useState } from 'react';
import type { GSymbol, GEdge } from '../types';
import { PageWindow, usePageWindow } from './PageWindow';

export default function GraphTable({
  edges,
  symbols,
  bySymbol,
  inspect,
}: {
  edges: GEdge[];
  symbols: GSymbol[];
  bySymbol: Map<string, GSymbol>;
  inspect: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const dependencies = usePageWindow(edges, 20);
  const inventory = usePageWindow(symbols, 20);
  function name(id: string) {
    const symbol = bySymbol.get(id);
    if (!symbol) return <code>{id}</code>;
    return (
      <button className="theme" type="button" onClick={() => inspect(id)}>
        {symbol.qualified_name} / {symbol.path} / {symbol.snapshot}{' '}
        {symbol.commit_sha?.slice(0, 12)}
      </button>
    );
  }
  return (
    <details className="panel graph-table" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Accessible graph table and provenance</summary>
      {open && (
        <>
          <p>
            Choose a source or target to inspect its recorded snapshot. Text search filters the
            diagram only.
          </p>
          <PageWindow label="Dependencies" range={dependencies} />
          {dependencies.total ? (
            <div
              className="graph-scroll"
              tabIndex={0}
              role="region"
              aria-label="Scrollable dependency table"
            >
              <table>
                <caption>Recorded dependencies for the selected confidence</caption>
                <thead>
                  <tr>
                    <th scope="col">Source</th>
                    <th scope="col">Relationship</th>
                    <th scope="col">Target</th>
                    <th scope="col">Evidence</th>
                  </tr>
                </thead>
                <tbody>
                  {dependencies.items.map((edge) => (
                    <tr key={edge.id}>
                      <td>{name(edge.from_symbol_id)}</td>
                      <td>{edge.edge_kind}</td>
                      <td>{name(edge.to_symbol_id)}</td>
                      <td>{edge.confidence}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No dependencies recorded for this selection.</p>
          )}
          <h3>Contract inventory</h3>
          <PageWindow label="Inventory" range={inventory} />
          <ul>
            {inventory.items.map((s) => (
              <li key={s.id}>{name(s.id)}</li>
            ))}
          </ul>
        </>
      )}
    </details>
  );
}

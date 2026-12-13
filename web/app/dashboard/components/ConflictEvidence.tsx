'use client';
import { Fragment, useState } from 'react';
const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown) =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : 'not recorded';
export default function ConflictEvidence({ report }: { report: Record<string, unknown> }) {
  const [query, setQuery] = useState('');
  const [showReport, setShowReport] = useState(false);
  const evidence = object(report.evidence),
    diagnostics = list(evidence.introduced).map(object),
    changes = list(evidence.changes).map(object);
  const visible = diagnostics.filter((d) =>
    `${text(d.path)}:${text(d.line)}:${text(d.column)} TS${text(d.code)} ${text(d.message)}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <>
      {typeof report.reason === 'string' && <p>{report.reason}</p>}
      <h4>Combined-code diagnostics</h4>
      {diagnostics.length > 0 && (
        <label>
          Filter diagnostics
          <input
            type="search"
            placeholder="File, TS code or message"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      )}
      {visible.map((d, i) => (
        <article key={i}>
          <h5>
            {text(d.path)}:{text(d.line)}:{text(d.column)} / TS{text(d.code)}
          </h5>
          <pre>{text(d.message)}</pre>
        </article>
      ))}
      {!visible.length && (
        <p>
          {diagnostics.length
            ? 'No diagnostics match this filter.'
            : 'No new compiler diagnostics recorded. This does not establish semantic safety.'}
        </p>
      )}
      <h4>Changed contracts</h4>
      {changes.map((c, i) => (
        <details key={i}>
          <summary>
            {text(c.name)} / {text(c.path)}:{text(c.line)} / {text(c.side)}
          </summary>
          <h5>Before</h5>
          <pre>{JSON.stringify(c.before, null, 2)}</pre>
          {c.scope_changed === true && (
            <p className="notice">
              This file is outside this branch&apos;s selected TypeScript program. Export removal
              has not been established.
            </p>
          )}
          <h5>{c.scope_changed === true ? 'After (not analyzed)' : 'After'}</h5>
          <pre>{JSON.stringify(c.after, null, 2)}</pre>
          <h5>Recorded consumers on the other branch</h5>
          {list(c.consumers).map((consumer, j) => {
            const from = object(object(consumer).from);
            return (
              <p key={j}>
                {text(from.path)}:{text(from.line)}:{text(from.column)}
              </p>
            );
          })}
          {!list(c.consumers).length && <p>No consumer references recorded.</p>}
        </details>
      ))}
      {!changes.length && <p>No contract changes recorded.</p>}
      {list(evidence.limitations).length > 0 && (
        <div className="notice">
          <h4>Analysis limitations</h4>
          <ul>
            {list(evidence.limitations).map((l, i) => (
              <li key={i}>{text(l)}</li>
            ))}
          </ul>
        </div>
      )}
      <details>
        <summary>Base, input commits and candidate tree</summary>
        <dl>
          <dt>Base commit</dt>
          <dd className="wrap">
            <code>{text(report.base_sha)}</code>
          </dd>
          {list(report.input_shas).map((sha, i) => (
            <Fragment key={i}>
              <dt className="wrap">{text(list(report.refs)[i])}</dt>
              <dd className="wrap">
                <code>{text(sha)}</code>
              </dd>
            </Fragment>
          ))}
          <dt>Candidate tree</dt>
          <dd className="wrap">
            <code>{text(report.candidate_tree_oid)}</code>
          </dd>
        </dl>
      </details>
      <details onToggle={(event) => setShowReport(event.currentTarget.open)}>
        <summary>Complete preflight JSON</summary>
        {showReport && <pre>{JSON.stringify(report, null, 2)}</pre>}
      </details>
    </>
  );
}

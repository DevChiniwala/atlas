import type { GChangeset, GSession, Receipt } from '../types';

const time = (value?: string) => (value ? Date.parse(value) : NaN);
const clock = (value: number) =>
  new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export default function SessionTimeline({
  sessions,
  changesets,
  receipts,
  openReceipt,
}: {
  sessions: GSession[];
  changesets: GChangeset[];
  receipts: Receipt[];
  openReceipt: (id: string) => void;
}) {
  const rows = sessions.slice(-8);
  const stamps = [
    ...rows.flatMap((s) => [time(s.started_at), time(s.ended_at)]),
    ...changesets.map((c) => time(c.created_at)),
  ].filter(Number.isFinite);
  if (!rows.length || !stamps.length) return null;
  const start = Math.min(...stamps);
  const end = Math.max(Math.max(...stamps), start + 60_000);
  const at = (value: number) => ((value - start) / (end - start)) * 100;
  const verdicts = new Map(receipts.map((r) => [r.id, r.verdict]));
  return (
    <section className="panel atlas-timeline" aria-labelledby="atlas-timeline-title">
      <div className="atlas-panel-head">
        <h2 id="atlas-timeline-title">Session timeline</h2>
        <span>
          {clock(start)} – {clock(end)}
        </span>
      </div>
      <ol className="atlas-timeline-rows">
        {rows.map((session) => {
          const begin = time(session.started_at);
          if (!Number.isFinite(begin)) return null;
          const ended = time(session.ended_at);
          const active = !Number.isFinite(ended);
          const left = at(begin);
          const width = Math.max(at(active ? end : ended) - left, 1);
          return (
            <li key={session.id}>
              <div className="atlas-timeline-label">
                <b>{session.agent}</b>
                <span>
                  {session.branch_ref.replace(/^refs\/heads\//, '')} ·{' '}
                  {active ? 'active' : session.status}
                </span>
              </div>
              <div className="atlas-timeline-track">
                <span
                  className={active ? 'atlas-timeline-bar active' : 'atlas-timeline-bar'}
                  style={{ left: `${left}%`, width: `${width}%` }}
                  title={`${clock(begin)} – ${active ? 'now' : clock(ended)}`}
                />
                {changesets
                  .filter((c) => c.session_id === session.id && Number.isFinite(time(c.created_at)))
                  .map((change) => {
                    const when = time(change.created_at);
                    const verdict = change.receipt_id ? verdicts.get(change.receipt_id) : undefined;
                    const tone =
                      verdict === 'PASS' ? ' pass' : verdict === 'FAIL' ? ' fail' : ' pending';
                    const style = { left: `${at(when)}%` };
                    return change.receipt_id ? (
                      <button
                        key={change.id}
                        type="button"
                        className={'atlas-timeline-mark' + tone}
                        style={style}
                        aria-label={`Receipt ${change.receipt_id}, ${verdict ?? 'no verdict'}, ${clock(when)}`}
                        title={`${change.receipt_id} · ${verdict ?? 'no verdict'}`}
                        onClick={() => openReceipt(change.receipt_id!)}
                      />
                    ) : (
                      <span
                        key={change.id}
                        className="atlas-timeline-mark"
                        style={style}
                        title={`Change ${change.head_sha.slice(0, 7)} at ${clock(when)}`}
                      />
                    );
                  })}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="atlas-timeline-key">
        <span>
          <i className="atlas-timeline-bar active" /> active session
        </span>
        <span>
          <i className="atlas-timeline-mark pass" /> passing receipt
        </span>
        <span>
          <i className="atlas-timeline-mark fail" /> failing receipt
        </span>
        <span>Select a receipt mark to open its evidence.</span>
      </p>
    </section>
  );
}

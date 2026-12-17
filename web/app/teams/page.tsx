import { publicMetadataFor } from '../../publication.mjs';
import { repository } from '../../release.mjs';
import Waitlist from '../experience/Waitlist';
import { SitePage, Term } from '../site';
import '../pages.css';

export const metadata = { ...publicMetadataFor('/teams/'), title: 'Atlas for teams | atlas' };

const waitlistEnabled = process.env.NEXT_PUBLIC_ATLAS_WAITLIST === '1';

const today = [
  [
    'A policy everyone agrees on',
    'The checks ATLAS may run are approved once and pinned by a SHA-256 fingerprint. If the policy changes, it needs approving again.',
    'atlas config approve --expect <sha256> --accept-execution',
  ],
  [
    'Receipts as an audit trail',
    'Every verification records its inputs, the exact tree, the policy and the result, so anyone can see why something landed or why it did not.',
    'atlas receipt show <receipt-id>',
  ],
  [
    'Landing that cannot race',
    'A staging ref moves only if both branches and the target are exactly as the receipt saw them. Otherwise nothing moves.',
    'atlas land --receipt <id> --target refs/heads/atlas/staging',
  ],
  [
    'One view for every agent',
    'Claude Code hooks, Codex events and MCP tools write to the same local ledger, shown in the dashboard on 127.0.0.1.',
    'atlas open',
  ],
];

export default function Teams() {
  return (
    <SitePage current="/teams/">
      <section className="v3-wrap pg-hero pg-center" id="waitlist">
        <span className="v3-tag v3-tag-good">Atlas for teams</span>
        <h1 className="v3-h1" style={{ marginTop: 26 }}>
          Many agents. Many engineers.
          <br />
          <em>One verified main.</em>
        </h1>
        <p className="v3-lede">
          ATLAS is free and open source today, and teams can use all of it. Next, we are building
          what teams need to run it across machines.
        </p>
        <div className="pg-waitlist">
          {waitlistEnabled ? (
            <Waitlist />
          ) : (
            <div className="v3-actions" style={{ justifyContent: 'center' }}>
              <a className="v3-btn v3-btn-lime v3-btn-lg" href="/downloads/">
                Install Atlas
              </a>
              <a className="v3-btn v3-btn-ghost v3-btn-lg" href={repository + '/discussions'}>
                Tell us what your team needs
              </a>
            </div>
          )}
        </div>
      </section>

      <section className="pg-block" aria-label="How a team runs ATLAS">
        <div className="v3-wrap">
          <div className="v3-card pg-flow">
            <div className="pg-flow-stack">
              <div className="pg-flow-item">
                <b>Engineer A</b>
                <span className="v3-dim">Claude Code, Codex</span>
              </div>
              <div className="pg-flow-item">
                <b>Engineer B</b>
                <span className="v3-dim">Claude Code</span>
              </div>
              <div className="pg-flow-item">
                <b>Engineer C</b>
                <span className="v3-dim">Any MCP client</span>
              </div>
            </div>
            <span aria-hidden="true" />
            <div className="pg-flow-hub">
              <span className="v3-mono v3-accent">atlas gate</span>
              <h2 className="v3-h3" style={{ marginTop: 8 }}>
                One approved policy
              </h2>
              <p className="v3-p">Preflight every pair, verify in a sealed box, write a receipt.</p>
            </div>
            <span aria-hidden="true" />
            <div className="pg-flow-box">
              <span className="v3-mono v3-dim">refs/heads/atlas/staging</span>
              <h2 className="v3-h3" style={{ marginTop: 8 }}>
                Only proven trees
              </h2>
              <p className="v3-p">
                Moved by one compare-and-swap, with the receipt that allowed it.
              </p>
            </div>
          </div>
          <p className="v3-dim" style={{ marginTop: 14, fontSize: 13 }}>
            Today each engineer runs ATLAS on their own machine.
          </p>
        </div>
      </section>

      <section className="v3-section" aria-labelledby="today-title">
        <div className="v3-wrap">
          <div className="v3-head">
            <div>
              <span className="v3-kick">Available today · open source</span>
              <h2 id="today-title" className="v3-h2">
                What teams get now.
              </h2>
            </div>
            <a className="v3-btn v3-btn-lime" href="/downloads/">
              Install Atlas
            </a>
          </div>
          <div className="v3-grid-2" style={{ marginTop: 48 }}>
            {today.map(([title, text, command]) => (
              <div className="v3-card pg-card v3-lift" key={title}>
                <h3 className="v3-h3">{title}</h3>
                <p className="v3-p">{text}</p>
                <Term>
                  <span className="t-dim">$</span> {command}
                </Term>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="v3-section" aria-labelledby="next-title">
        <div className="v3-wrap v3-split">
          <div>
            <span className="v3-kick">On the roadmap</span>
            <h2 id="next-title" className="v3-h2" style={{ marginTop: 18 }}>
              What we&rsquo;re building for teams.
            </h2>
            <p className="v3-lede" style={{ marginTop: 22 }}>
              These are not available yet. Tell us which matters most to your team.
            </p>
          </div>
          <div style={{ display: 'grid', gap: 12 }}>
            <div className="v3-card pg-card">
              <span className="v3-tag">planned</span>
              <h3 className="v3-h3">Coordination across machines</h3>
              <p className="v3-p">
                Intents, claims and receipts shared between engineers, not only between agents on
                one laptop.
              </p>
            </div>
            <div className="v3-card pg-card">
              <span className="v3-tag">planned</span>
              <h3 className="v3-h3">Identities for agents and people</h3>
              <p className="v3-p">
                Know which engineer ran which agent, on every session and receipt.
              </p>
            </div>
            <div className="v3-card pg-card" style={{ borderStyle: 'dashed' }}>
              <span className="v3-tag v3-tag-good">your input</span>
              <h3 className="v3-h3">Tell us what your team needs</h3>
              <p className="v3-p">
                Open a thread in{' '}
                <a className="v3-link" href={repository + '/discussions'}>
                  GitHub Discussions
                </a>
                . The roadmap is public.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="v3-section" aria-labelledby="faq-title">
        <div className="v3-wrap">
          <h2 id="faq-title" className="v3-h2 pg-center">
            Questions from teams
          </h2>
          <div className="pg-faq">
            <details open>
              <summary>Is ATLAS free for teams?</summary>
              <p className="v3-p">
                Yes. ATLAS is open source under Apache-2.0, and everything under &ldquo;What teams
                get now&rdquo; is in it.
              </p>
            </details>
            <details>
              <summary>Does our code leave our machines?</summary>
              <p className="v3-p">
                No. The ledger, the sealed verifier and the dashboard API run locally.
              </p>
            </details>
            <details>
              <summary>Which languages does ATLAS understand?</summary>
              <p className="v3-p">
                TypeScript today. When ATLAS cannot analyse something, it reports UNKNOWN rather
                than passing it.
              </p>
            </details>
          </div>
        </div>
      </section>
    </SitePage>
  );
}

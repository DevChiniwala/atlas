import type { CSSProperties } from 'react';
import { publicMetadataFor } from '../publication.mjs';
import { betaTag, releasePublished, repository } from '../release.mjs';
import { Demo, Header } from './components';
import { SiteFooter, Term } from './site';
import Workflow from './experience/Workflow';
import ProductLab from './experience/ProductLab';
import Waitlist from './experience/Waitlist';
import './marketing.css';
import './atlas-experience.css';
import './home.css';

const waitlistEnabled = process.env.NEXT_PUBLIC_ATLAS_WAITLIST === '1';

export const metadata = publicMetadataFor('/');

const receipt: [string, string][][] = [
  [['id', 'fixture-compatible']],
  [
    ['claude code', 'agent/auth'],
    ['codex', 'agent/client'],
  ],
  [
    ['preflight', 'contract break found'],
    ['symbol', 'AuthResponse.userId'],
    ['caller', 'src/consumer.ts:2'],
    ['repair', 'both use subjectId'],
  ],
  [
    ['sandbox', 'no network · read-only'],
    ['tree', 'sample-repaired-tree'],
  ],
];

const stats = [
  ['10/10', 'v3-accent', 'labelled cross-file contract breaks caught by ATLAS'],
  ['0/10', 'v3-bad', 'caught by Git and path-overlap checks on the same set'],
  ['24/24', '', 'benchmark fixtures end exactly as expected'],
  ['4.7×', '', 'faster median CLI preflight in the Windows snapshot benchmark'],
];

const trust = [
  [
    '.git/atlas',
    'Local ledger',
    'Sessions, intents and receipts live in SQLite inside your repository. No account and no cloud.',
  ],
  [
    '--network=none',
    'Sealed verifier',
    'Checks run with no network and a read-only filesystem, as an unprivileged user, capped at 512 MB and 1 CPU.',
  ],
  [
    '127.0.0.1:7431',
    'Loopback-only API',
    'The dashboard API listens only on your machine, and its token stays in the URL fragment.',
  ],
  [
    'UNKNOWN',
    'Honest scope',
    'TypeScript today. When ATLAS cannot decide, it says UNKNOWN instead of guessing.',
  ],
];

export default function Home() {
  return (
    <>
      <Header landing current="/" />
      <main id="main" className="atlas-experience atlas-new-home v3">
        <section id="product" className="home-hero">
          <div className="v3-grid-bg home-hero-grid" aria-hidden="true" />
          <div className="v3-wrap home-hero-layout">
            <div>
              <a className="v3-chip v3-rise" href="/changelog/">
                <b>{releasePublished() ? betaTag : 'Beta'}</b>
                Open source under Apache-2.0
                <span className="v3-accent">Read the changelog →</span>
              </a>
              <h1 className="v3-h1 v3-rise home-title" style={{ '--d': '0.08s' } as CSSProperties}>
                Agents pass alone.
                <br />
                <em>Atlas proves they pass together.</em>
              </h1>
              <p className="v3-lede v3-rise home-lede" style={{ '--d': '0.16s' } as CSSProperties}>
                Claude Code, Codex and other agents can each pass their own checks and still break
                each other&rsquo;s code. ATLAS catches those breaks before the merge, proves the fix
                in a sealed sandbox, and lands only what it proved.
              </p>
              <div
                className="v3-actions v3-rise home-actions"
                style={{ '--d': '0.24s' } as CSSProperties}
              >
                <a className="v3-btn v3-btn-lime v3-btn-lg" href="/downloads/">
                  Install Atlas
                </a>
                <a className="v3-btn v3-btn-ghost v3-btn-lg" href={repository}>
                  <span className="v3-accent" aria-hidden="true">
                    ★
                  </span>{' '}
                  Star on GitHub
                </a>
              </div>
              <p className="home-sublinks">
                <a className="v3-link" href="/demo/">
                  Try the interactive demo
                </a>
                <a className="v3-link" href="/docs/getting-started/">
                  Quickstart
                </a>
                <span className="v3-dim v3-mono">macOS · Linux · Windows · no account</span>
              </p>
            </div>
            <figure className="home-receipt v3-rise" style={{ '--d': '0.2s' } as CSSProperties}>
              <figcaption className="v3-mono v3-dim">
                <span>$ atlas verify agent/auth agent/client</span>
                <span>sample receipt</span>
              </figcaption>
              <div className="v3-printer" />
              <div className="v3-paper-clip">
                <div className="v3-receipt v3-feed">
                  <div className="v3-rc home-receipt-head">
                    <span>ATLAS</span>
                    <span>INTEGRATION RECEIPT</span>
                  </div>
                  {receipt.map((group, i) => (
                    <div key={i}>
                      {i > 0 && <div className="v3-rc-cut" />}
                      {group.map(([k, v]) => (
                        <div className="v3-rc" key={k}>
                          <span>{k}</span>
                          <span>{v}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                  <div className="v3-rc-cut" />
                  <div className="v3-rc home-receipt-result">
                    <span>result</span>
                    <span className="v3-stamp v3-thump">PASS</span>
                  </div>
                  <div className="v3-rc">
                    <span>landed</span>
                    <span>refs/heads/atlas/staging</span>
                  </div>
                </div>
              </div>
              <p className="v3-dim home-receipt-note">
                Every integration gets a receipt: what was checked, where, and the result.
              </p>
            </figure>
          </div>
          <div className="v3-wrap home-works" aria-label="Works with">
            <span className="v3-mono v3-dim">Works with</span>
            <b>Claude Code</b>
            <b>Codex</b>
            <b>Any MCP client</b>
            <b>Git</b>
            <b>TypeScript projects</b>
          </div>
          <div className="v3-wrap home-lab" id="problem">
            <div className="v3-head">
              <div>
                <span className="v3-kick">The problem</span>
                <h2 className="v3-h2">
                  Git merges text.
                  <br />
                  <span>Your build breaks on contracts.</span>
                </h2>
              </div>
              <p className="v3-p home-lab-note">
                Run the sample: two branches that pass alone, a clean merge, and the combined tree
                that fails until ATLAS catches it.
              </p>
            </div>
            <ProductLab />
            <details id="comparison">
              <summary>Compare the raw terminal output</summary>
              <figure className="experience-reveal" aria-label="Sample ATLAS integration checks">
                <div className="experience-reveal-bar">
                  <strong>Candidate review</strong>
                  <span>auth-contract / sample repository</span>
                </div>
                <div className="experience-proof-layout">
                  <div className="experience-review">
                    <span className="experience-eyebrow">Branch inputs</span>
                    <div className="experience-branch">
                      <code>agent/auth</code>
                      <b>Backend contract</b>
                      <span>Typecheck passed</span>
                    </div>
                    <div className="experience-branch">
                      <code>agent/client</code>
                      <b>Client consumer</b>
                      <span>Typecheck passed</span>
                    </div>
                    <div className="experience-gate">
                      <span>ATLAS verification</span>
                      <strong>Candidate rejected</strong>
                    </div>
                  </div>
                  <Demo />
                </div>
                <figcaption>
                  Simulated example. The two branches pass alone; their combined tree breaks
                  TypeScript.
                </figcaption>
              </figure>
            </details>
          </div>
        </section>

        <section className="v3-section" aria-labelledby="audience-title">
          <div className="v3-wrap">
            <span className="v3-kick">Who it&rsquo;s for</span>
            <h2 id="audience-title" className="v3-h2" style={{ marginTop: 18 }}>
              One developer with three agents.
              <br />
              <span>Or a team with thirty.</span>
            </h2>
            <div className="v3-grid-2 home-audience">
              <div className="v3-card v3-lift">
                <span className="v3-tag v3-tag-good">For solo developers</span>
                <h3 className="v3-h3">
                  Let agents work in parallel without babysitting the merge.
                </h3>
                <ul className="v3-list">
                  <li>Catch breaks between agent branches before you merge</li>
                  <li>See every session, symbol and receipt on localhost</li>
                  <li>Hooks for Claude Code, events for Codex, MCP for the rest</li>
                  <li>Free and open source, with no account</li>
                </ul>
                <a className="v3-btn v3-btn-lime" href="/downloads/">
                  Install Atlas
                </a>
              </div>
              <div className="v3-card v3-lift">
                <span className="v3-tag">For engineering teams</span>
                <h3 className="v3-h3">
                  Hold every agent, and every engineer, to the same proof before main.
                </h3>
                <ul className="v3-list">
                  <li>One approved policy, pinned by its SHA-256 fingerprint</li>
                  <li>Receipts that record what was checked, and where</li>
                  <li>Landing that moves a ref only if nothing changed underneath</li>
                  <li className="v3-dim">On the roadmap: coordination across machines</li>
                </ul>
                <a className="v3-btn v3-btn-ghost" href="/teams/">
                  Atlas for teams →
                </a>
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="v3-section" aria-labelledby="how-title">
          <div className="v3-wrap">
            <span className="v3-kick">How it works</span>
            <h2 id="how-title" className="v3-h2" style={{ marginTop: 18 }}>
              From parallel work
              <br />
              <span>to one verified main.</span>
            </h2>
            <div className="home-workflow">
              <Workflow />
            </div>
          </div>
        </section>

        <section id="benchmarks" className="v3-section" aria-label="Benchmark results">
          <div className="v3-wrap">
            <div className="v3-grid-4 home-stats">
              {stats.map(([value, tone, label]) => (
                <div key={value}>
                  <div className={`v3-num ${tone}`}>{value}</div>
                  <p className="v3-p">{label}</p>
                </div>
              ))}
            </div>
            <div className="v3-head home-stats-foot">
              <span className="v3-dim">
                Measured on the project&rsquo;s own synthetic corpus. The machine, method and raw
                results are public.
              </span>
              <a className="v3-btn v3-btn-ghost" href="/benchmarks/">
                Read the methodology →
              </a>
            </div>
          </div>
        </section>

        <section id="capabilities" className="v3-section" aria-labelledby="dash-title">
          <div className="v3-wrap v3-split home-dash">
            <div>
              <span className="v3-kick">Local dashboard</span>
              <h2 id="dash-title" className="v3-h2" style={{ marginTop: 18 }}>
                Everything your agents did, on localhost.
              </h2>
              <p className="v3-lede" style={{ marginTop: 22 }}>
                Run <code>atlas open</code> and the dashboard opens on 127.0.0.1: sessions, the
                dependency graph, receipts and the gate decision.
              </p>
              <div className="v3-actions" style={{ marginTop: 30 }}>
                <a className="v3-btn v3-btn-ghost v3-btn-lg" href="/dashboard/?sample=1">
                  Open the sample dashboard →
                </a>
              </div>
            </div>
            <div className="home-dash-frame" aria-hidden="true">
              <div className="home-dash-bar">
                <i />
                <i />
                <i />
                <span className="v3-mono">127.0.0.1:7431</span>
              </div>
              <div className="home-dash-body">
                <div className="home-dash-side">
                  <span className="on">Overview</span>
                  <span>Graph</span>
                  <span>Runs</span>
                  <span>Verification</span>
                </div>
                <div className="home-dash-main">
                  <div className="home-dash-gate">
                    <span className="v3-tag v3-tag-bad">gate: blocked</span>
                    <b>Blocked by a contract break</b>
                    <small>userId renamed to subjectId · read by LoginPage</small>
                  </div>
                  <div className="home-dash-tiles">
                    <span>
                      <small>Receipts</small>2
                    </span>
                    <span>
                      <small>Sessions</small>2
                    </span>
                    <span>
                      <small>Symbols</small>2
                    </span>
                  </div>
                  <div className="home-dash-graph">
                    <span>AuthResponse</span>
                    <i />
                    <span className="bad">LoginPage</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="open-source" className="v3-section" aria-labelledby="oss-title">
          <div className="v3-wrap v3-split">
            <div>
              <span className="v3-kick">Open source</span>
              <h2 id="oss-title" className="v3-h2" style={{ marginTop: 18 }}>
                Built in the open.
                <br />
                <span>Apache-2.0.</span>
              </h2>
              <p className="v3-lede" style={{ marginTop: 22 }}>
                The Go CLI, the TypeScript analyzer, the verifier image and this website all live in
                one public repository. Read it, run it, change it, and tell us what breaks.
              </p>
              <div className="v3-actions" style={{ marginTop: 30 }}>
                <a className="v3-btn v3-btn-ghost v3-btn-lg" href="/open-source/">
                  Roadmap and contributing
                </a>
              </div>
            </div>
            <Term title="build it from source">
              <span className="t-dim">$</span> git clone {repository}
              {'\n'}
              <span className="t-dim">$</span> cd atlas
              {'\n'}
              <span className="t-dim">$</span> pnpm install --frozen-lockfile --ignore-scripts
              {'\n'}
              <span className="t-dim">$</span> pnpm demo
              {'\n'}
              <span className="t-dim">$</span> go test -race ./...
              {'\n'}
              <span className="t-dim"># Go 1.27.5 · Node 22.24.0 · pnpm 10.33.2</span>
            </Term>
          </div>
        </section>

        <section className="v3-section" aria-labelledby="trust-title">
          <div className="v3-wrap">
            <div className="v3-head">
              <div>
                <span className="v3-kick">Trust</span>
                <h2 id="trust-title" className="v3-h2">
                  Your code stays
                  <br />
                  <span>on your machine.</span>
                </h2>
              </div>
              <a className="v3-btn v3-btn-ghost" href="/security/">
                How ATLAS keeps you safe →
              </a>
            </div>
            <div className="v3-grid-4 home-trust">
              {trust.map(([code, title, text]) => (
                <div className="v3-card v3-lift" key={title}>
                  <span className="v3-mono v3-accent">{code}</span>
                  <h3 className="v3-h3">{title}</h3>
                  <p className="v3-p">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {waitlistEnabled && <Waitlist />}

        <section id="integrations" className="v3-section" aria-labelledby="install-title">
          <div className="v3-wrap v3-split">
            <div>
              <span className="v3-kick">Install</span>
              <h2 id="install-title" className="v3-h2" style={{ marginTop: 18 }}>
                Three commands
                <br />
                <span>to your first receipt.</span>
              </h2>
              <p className="v3-lede" style={{ marginTop: 22 }}>
                Download the package for your platform, unpack it, then run these from inside the
                folder. It needs Node 22 and pnpm; Docker runs the sealed verifier.
              </p>
              <div className="v3-actions" style={{ marginTop: 30 }}>
                <a className="v3-btn v3-btn-lime v3-btn-lg" href="/downloads/">
                  Install Atlas
                </a>
                <a className="v3-btn v3-btn-ghost v3-btn-lg" href="/integrations/">
                  Connect your agents
                </a>
              </div>
            </div>
            <div className="home-install">
              <Term title="macOS and Linux">
                <span className="t-good">1</span> pnpm install --prod --frozen-lockfile
                --ignore-scripts{'\n'}
                <span className="t-good">2</span> ./bin/atlas doctor{'\n'}
                <span className="t-good">3</span> pnpm demo --text
              </Term>
              <Term title="Windows · PowerShell">
                <span className="t-good">1</span> pnpm install --prod --frozen-lockfile
                --ignore-scripts{'\n'}
                <span className="t-good">2</span> .\bin\atlas.exe doctor{'\n'}
                <span className="t-good">3</span> pnpm demo --text
              </Term>
            </div>
          </div>
        </section>

        <section className="v3-section home-cta">
          <div className="v3-wrap">
            <h2 className="home-cta-title">
              Run more agents.
              <br />
              <em>Break nothing.</em>
            </h2>
            <div className="v3-actions home-cta-actions">
              <a className="v3-btn v3-btn-lime v3-btn-lg" href="/downloads/">
                Install Atlas
              </a>
              <a className="v3-btn v3-btn-ghost v3-btn-lg" href={repository}>
                Star on GitHub
              </a>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

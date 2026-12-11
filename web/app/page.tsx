import { publicMetadataFor } from '../publication.mjs';
import { repository } from '../release.mjs';
import { Demo, Header } from './components';
import Workflow from './experience/Workflow';
import './marketing.css';
import './landing.css';

const resources = [
  ['Quickstart', 'Install the CLI and run your first local preflight.', '/docs/getting-started/'],
  [
    'Sample dashboard',
    'Inspect fixture agents, contracts, and verification receipts.',
    '/dashboard/',
  ],
  ['Benchmarks', 'Review the measured fixture results, methodology, and limits.', '/benchmarks/'],
] as const;

function MergeDiagram() {
  return (
    <figure className="home-diagram" aria-labelledby="diagram-caption">
      <div className="home-trace">
        <div className="home-branches">
          <div className="home-node">
            <small>agent/auth</small>
            <strong>Backend change</strong>
            <span>Renames userId</span>
          </div>
          <div className="home-node">
            <small>agent/client</small>
            <strong>Client change</strong>
            <span>Still reads userId</span>
          </div>
        </div>
        <svg viewBox="0 0 68 94" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 15h21q12 0 12 12v8q0 12 12 12h23M0 79h21q12 0 12-12v-8q0-12 12-12" />
        </svg>
        <div className="home-node home-gate">
          <small>ATLAS gate</small>
          <strong>Combined tree</strong>
          <span>Contract mismatch</span>
        </div>
      </div>
      <figcaption id="diagram-caption">
        Sample scenario. Both branches pass alone; the combined candidate does not.
      </figcaption>
    </figure>
  );
}

export const metadata = publicMetadataFor('/');

export default function Home() {
  return (
    <>
      <Header landing />
      <main id="main" className="atlas-home">
        <section id="product" className="home-hero">
          <div className="home-wrap home-hero-grid">
            <div className="home-copy">
              <span className="home-kicker">The integration layer for coding agents</span>
              <h1>
                Parallel agents.
                <br />
                <em>One verified result.</em>
              </h1>
              <p className="home-lede">
                Git can merge two passing branches into broken code. ATLAS catches incompatible
                TypeScript changes and checks the combined tree before it lands.
              </p>
              <div className="home-actions">
                <a className="home-primary" href="/demo/">
                  Try the interactive demo
                </a>
                <a className="home-secondary" href="/docs/getting-started/">
                  Quickstart
                </a>
              </div>
              <p className="home-note">Open source · Local-first · TypeScript beta</p>
            </div>
            <Demo />
          </div>
        </section>
        <div className="home-stack">
          <div className="home-wrap">
            <span className="home-kicker">Built for your existing workflow</span>
            <ul aria-label="Supported tools">
              <li>Claude Code</li>
              <li>Codex</li>
              <li>Git</li>
              <li>Docker verification</li>
            </ul>
          </div>
        </div>
        <section id="problem" className="home-section">
          <div className="home-wrap home-proof">
            <div className="home-copy">
              <span className="home-kicker">What Git doesn’t check</span>
              <h2>
                Different files.
                <br />
                The same contract.
              </h2>
              <p>
                One agent renames a field. Another adds a consumer for the old name. Nothing
                overlaps in Git, but the changes break when combined.
              </p>
              <a className="home-text-link" href="/demo/?scene=3">
                Inspect the sample conflict
              </a>
            </div>
            <MergeDiagram />
          </div>
        </section>
        <section id="how" className="home-section home-workflow">
          <div className="home-wrap">
            <div className="home-copy">
              <span className="home-kicker">How ATLAS works</span>
              <h2>Verify the result you’ll actually land.</h2>
              <p>
                Detect the risk, review the affected changes, and run approved checks on the exact
                candidate. Only a matching passing receipt makes it eligible for explicit staging.
              </p>
            </div>
            <Workflow />
          </div>
        </section>
        <section id="capabilities" className="home-section">
          <div className="home-wrap">
            <div className="home-copy">
              <span className="home-kicker">Product details</span>
              <h2>Go from example to your own repo.</h2>
            </div>
            <div className="home-resources" id="benchmarks">
              {resources.map(([title, description, href]) => (
                <a key={href} href={href}>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </a>
              ))}
            </div>
            <div className="home-integrations" id="integrations">
              <p>The public demo uses fixtures. The core verification workflow runs locally.</p>
              <a className="home-text-link" href="/integrations/">
                Explore integrations
              </a>
            </div>
          </div>
        </section>
        <section className="home-section home-closing">
          <div className="home-wrap">
            <div className="home-copy">
              <span className="home-kicker">ATLAS beta</span>
              <h2>Keep parallel work moving.</h2>
              <p>Check the combined code before it reaches your staging branch.</p>
            </div>
            <div className="home-actions">
              <a className="home-primary" href="/downloads/">
                Download beta
              </a>
              <a className="home-secondary" href={repository}>
                View on GitHub
              </a>
            </div>
          </div>
        </section>
      </main>
      <footer className="home-footer">
        <b>atlas / AGENT INTEGRATION</b>
        <a href="/docs/">Documentation</a>
        <a href={repository}>GitHub</a>
        <a href="/third-party-notices.txt">Third-party notices</a>
      </footer>
    </>
  );
}

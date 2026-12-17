import { publicMetadataFor } from '../publication.mjs';
import { betaTag, feedbackURL, releasePublished } from '../release.mjs';
import { Demo, Header } from './components';
import Workflow from './experience/Workflow';
import ProductLab from './experience/ProductLab';
import Waitlist from './experience/Waitlist';
import './marketing.css';
import './atlas-experience.css';

const waitlistEnabled = process.env.NEXT_PUBLIC_ATLAS_WAITLIST === '1';

export const metadata = publicMetadataFor('/');

export default function Home() {
  return (
    <>
      <Header landing />
      <main id="main" className="atlas-experience atlas-new-home">
        <section id="product" className="experience-hero">
          <div className="experience-wrap">
            <div className="experience-hero-copy">
              <a className="experience-pill" href="/downloads/">
                {releasePublished() && <span>{betaTag}</span>} Open-source beta
              </a>
              <h1>
                Parallel agents.
                <br />
                <em>One verified result.</em>
              </h1>
              <p>
                Run coding agents side by side. Catch the breaking changes Git misses and check the
                combined code before it lands.
              </p>
              <div className="experience-actions">
                <a className="experience primary-action" href="#atlas-lab">
                  Run the sample
                </a>
                {waitlistEnabled && (
                  <a className="experience secondary-action" href="#waitlist">
                    Join the waitlist
                  </a>
                )}
                <a className="experience secondary-action" href="/demo/">
                  Try the interactive demo
                </a>
                <a className="experience secondary-action" href="/docs/getting-started/">
                  Quickstart
                </a>
              </div>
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
            <div className="experience-toolstrip">
              <span>Fits the workflow you use</span>
              <b>Claude Code</b>
              <b>Codex</b>
              <b>Git</b>
              <b>Docker verification</b>
            </div>
          </div>
        </section>

        <section id="problem" className="experience-section">
          <div className="experience-wrap experience-story">
            <div>
              <span className="experience-eyebrow">The integration gap</span>
              <h2>A clean merge can still break your code.</h2>
            </div>
            <div>
              <p>
                One branch renames <code>userId</code>. The other adds a client that still reads it.
                Git sees different files; ATLAS traces the shared contract.
              </p>
              <a className="experience-link" href="/demo/?scene=3">
                Follow the contract break
              </a>
            </div>
          </div>
        </section>

        <section id="how" className="experience-section experience-process">
          <div className="experience-wrap">
            <div className="experience-section-head">
              <span className="experience-eyebrow">Inside the gate</span>
              <h2>
                Trace the change.
                <br />
                Verify the exact result.
              </h2>
              <p>From the first branch comparison to a receipt tied to the exact candidate tree.</p>
            </div>
            <Workflow />
          </div>
        </section>

        <section id="capabilities" className="experience-section">
          <div className="experience-wrap">
            <div className="experience-section-head">
              <span className="experience-eyebrow">See it work</span>
              <h2>Two ways into ATLAS.</h2>
            </div>
            <div className="experience-paths">
              <a href="/demo/" className="experience-path">
                <span className="experience-eyebrow">Guided walkthrough</span>
                <h3>Replay the conflict.</h3>
                <p>Follow six steps from a clean baseline to a verified repair.</p>
                <div className="experience-mini" aria-hidden="true">
                  <i></i>
                  <i></i>
                  <i></i>
                  <i></i>
                  <i></i>
                  <i></i>
                </div>
                <span className="experience-link">Explore the scenario</span>
              </a>
              <a href="/dashboard/?sample=1" className="experience-path">
                <span className="experience-eyebrow">Sample workspace</span>
                <h3>Inspect the evidence.</h3>
                <p>Open the dashboard and compare the passing and blocked example receipts.</p>
                <div className="experience-mini receipts" aria-hidden="true">
                  <span>
                    fixture-incompatible <b>FAIL</b>
                  </span>
                  <span>
                    fixture-compatible <b>PASS</b>
                  </span>
                </div>
                <span className="experience-link">Open the dashboard</span>
              </a>
            </div>
          </div>
        </section>

        {waitlistEnabled && <Waitlist />}
        <section id="integrations" className="experience-section experience-start">
          <div className="experience-wrap experience-story">
            <div>
              <span className="experience-eyebrow">Run it locally</span>
              <h2>Try it in your own repo.</h2>
              <p>
                Source, Git history, and the local ledger stay on your machine in the core workflow.
              </p>
              <div className="experience-actions">
                <a className="experience primary-action" href="/downloads/">
                  Download beta
                </a>
                <a className="experience secondary-action" href="/docs/getting-started/">
                  Read the quickstart
                </a>
              </div>
            </div>
            <div className="experience-install">
              <span className="experience-eyebrow">With the ATLAS CLI installed</span>
              <pre>{'$ atlas doctor\n$ atlas init\n$ atlas preflight agent/auth agent/client'}</pre>
              <p>Use your own branch names. Review the local policy before running verification.</p>
              <div id="benchmarks">
                <a className="experience-link" href="/benchmarks/">
                  Benchmarks
                </a>
                <a className="experience-link" href="/integrations/">
                  Integrations
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="experience-footer">
        <b>atlas / AGENT INTEGRATION</b>
        <a href="/docs/">Documentation</a>
        <a href={feedbackURL}>Give feedback</a>
        <a href="/third-party-notices.txt">Third-party notices</a>
      </footer>
    </>
  );
}

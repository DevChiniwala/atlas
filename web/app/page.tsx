import { publicMetadataFor } from "../publication.mjs";
import { Header, Demo } from "./components";
import Workflow from "./experience/Workflow";
import HeroPreview from "./experience/HeroPreview";
import "./marketing.css";
const problems = [
  ["Duplicate work", "Agents can independently implement the same change."],
  ["Stale context", "A decision can outlive the contract it was based on."],
  [
    "Semantic conflicts",
    "Different files can contain incompatible assumptions.",
  ],
  [
    "Clean merges, broken builds",
    "Git combines text. Combined checks establish what actually passes.",
  ],
];

const features = [
  [
    "Semantic contract detection",
    "TypeScript compiler evidence across separate files.",
  ],
  [
    "Isolated Git candidates",
    "Inspect committed branch combinations without changing your checkout.",
  ],
  [
    "Verification receipts",
    "Checks tied to an exact tree, policy and execution image.",
  ],
  [
    "Temporal evidence",
    "Trace contract signatures, dependencies and prior decisions.",
  ],
  [
    "Local event ledger",
    "Inspect recorded events and integration evidence locally.",
  ],
  [
    "Optional OpenCrawl",
    "Retrieve untrusted supporting context through discovered MCP tools.",
  ],
];
export const metadata = publicMetadataFor("/");
export default function Home() {
  return (
    <>
      <Header />
      <main id="main" className="marketing">
        <section className="v2-hero" id="product">
          <div className="hero-copy">
            <span className="eyebrow">AI AGENT INFRASTRUCTURE</span>
            <h1>
              Run parallel
              <br />
              coding agents
              <br />
              without breaking
              <br />
              <em>main.</em>
            </h1>
            <p>
              ATLAS coordinates parallel coding agents, detects risky
              dependencies, verifies their combined code, and keeps unverified
              changes out of its controlled landing flow.
            </p>
            <div className="actions">
              <a className="primary" href="/demo/">
                Try demo
              </a>
              <a className="secondary" href="/docs/">
                Read docs
              </a>
            </div>
            <p className="fine">
              Parallel agents. One verified result.
              <br />
              Development preview / Checks reduce risk, not every possible bug.
            </p>
          </div>
          <HeroPreview />
        </section>
        <div className="harness-strip">
          <span>
            WORKS WITH
            <br />
            YOUR AGENTS & TOOLING
          </span>
          <b>
            Claude Code <small>Opt-in hooks</small>
          </b>
          <b>
            Codex <small>Explicit execution</small>
          </b>
          <b>
            Git <small>Immutable commits</small>
          </b>
          <b>
            Docker <small>Isolated verification</small>
          </b>
        </div>
        <section className="paper problem" id="problem">
          <div>
            <span className="eyebrow">THE PROBLEM</span>
            <h2>
              Multi-agent coding
              <br />
              moves fast, but it is
              <br />
              hard to keep in sync.
            </h2>
          </div>
          <div className="problem-grid">
            {problems.map(([title, text]) => (
              <article key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="how">
          <span className="eyebrow">HOW ATLAS WORKS</span>
          <h2>
            From parallel ideas
            <br />
            to one verified result.
          </h2>
          <Workflow />
        </section>
        <section className="platform" id="capabilities">
          <div>
            <span className="eyebrow">THE ATLAS PLATFORM</span>
            <h2>
              The infrastructure
              <br />
              layer for multi-agent
              <br />
              development.
            </h2>
          </div>
          <div className="capability-grid">
            {features.map(([title, text], index) => (
              <a
                href={
                  [
                    "/docs/concepts/",
                    "/docs/concepts/",
                    "/docs/cli/",
                    "/docs/concepts/",
                    "/docs/security/",
                    "/docs/opencrawl/",
                  ][index]
                }
                key={title}
              >
                <h3>{title}</h3>
                <p>{text}</p>
                <small>Development preview</small>
              </a>
            ))}
          </div>
        </section>
        <section className="developer-story" id="integrations">
          <div>
            <span className="eyebrow">DEVELOPER EXPERIENCE</span>
            <h2>
              A concrete failure.
              <br />
              Evidence you can inspect.
            </h2>
            <p>
              Both branches pass alone. Git sees no textual conflict. See why
              the combined result still needs verification.
            </p>
            <a className="text-link" href="/docs/">
              Run the local CLI fixture
            </a>
          </div>
          <Demo />
        </section>
        <section className="paper methodology" id="benchmarks">
          <div>
            <a href="/benchmarks/" className="eyebrow">
              BENCHMARKS / METHODOLOGY
            </a>
            <h2>
              Measure the result.
              <br />
              Keep the evidence.
            </h2>
            <p>
              Deterministic fixtures are not real-agent productivity
              measurements. No speculative speedup or success-rate claims.
            </p>
          </div>
          <div className="metric-grid">
            {[
              "Integrated check outcomes",
              "Conflict precision and recall",
              "Verification overhead",
              "Cost per accepted change",
            ].map((title) => (
              <article key={title}>
                <h3>{title}</h3>
                <p>
                  Evaluation dimension. See the recorded corpus and its
                  limitations.
                </p>
              </article>
            ))}
          </div>
        </section>
        <section className="v2-closing">
          <h2>Scale your engineering with AI agents.</h2>
          <p>Make parallel changes visible. Verify the combined result.</p>
          <div className="actions">
            <a className="primary" href="/demo/">
              Try interactive demo
            </a>
            <a className="secondary" href="/docs/">
              Read docs
            </a>
          </div>
        </section>
      </main>
      <footer>
        <b>atlas / AI AGENT INFRASTRUCTURE</b>
        <a href="/docs/">Documentation</a>
        <a href="https://github.com/DevChiniwala/atlas">GitHub</a>
        <a href="/third-party-notices.txt">Third-party notices</a>
      </footer>
    </>
  );
}

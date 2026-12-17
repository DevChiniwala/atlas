import { publicMetadataFor } from '../../publication.mjs';
import { repository } from '../../release.mjs';
import { SitePage, Term } from '../site';
import '../pages.css';

export const metadata = { ...publicMetadataFor('/open-source/'), title: 'Open source | atlas' };

const roadmap = [
  ['now', 'Corrective beta', 'Ship the receipt-integrity and cleanup fixes that followed beta.4.'],
  [
    'next',
    'First real integrations',
    'Try the demo, policy check and receipt flow with five willing users, and see where they get stuck.',
  ],
  [
    'later',
    'Trust and performance',
    'Tie the dashboard selection to the admitted commits, and keep large ledgers fast to read.',
  ],
  [
    'later',
    'Evidence quality',
    'Exercise real TypeScript project layouts while keeping all 24 labelled cases.',
  ],
];

const tree = [
  ['cmd/', 'the atlas CLI, in Go'],
  ['internal/', 'ledger, receipts, sandbox, verification'],
  ['analyzers/', 'the TypeScript contract analyzer'],
  ['adapters/', 'MCP server and OpenCrawl context'],
  ['web/', 'this website and the dashboard'],
  ['benchmarks/', 'the labelled corpus and runner'],
  ['docs/', 'protocol, security, roadmap'],
];

const areas = [
  [
    'Go',
    'CLI and ledger',
    'Commands, the SQLite ledger, landing and the sandbox.',
    'cmd/ · internal/',
  ],
  [
    'TypeScript',
    'Contract analyzer',
    'Symbol tracing, project layouts and new kinds of breaks.',
    'analyzers/',
  ],
  ['Next.js', 'Website and dashboard', 'These pages and the local dashboard.', 'web/'],
  [
    'Markdown',
    'Docs and benchmarks',
    'Guides, examples and new labelled cases for the corpus.',
    'docs/ · benchmarks/',
  ],
];

export default function OpenSource() {
  return (
    <SitePage current="/open-source/">
      <section className="v3-wrap pg-hero">
        <span className="v3-kick">Open source</span>
        <div className="pg-hero-split">
          <h1 className="v3-h1">
            Built in the open.
            <br />
            <em>Yours to read, run and change.</em>
          </h1>
          <div>
            <p className="v3-lede">
              ATLAS is Apache-2.0. The CLI, the analyzer, the verifier image, the dashboard and this
              website all live in one public repository.
            </p>
            <div className="v3-actions" style={{ marginTop: 28 }}>
              <a className="v3-btn v3-btn-lime v3-btn-lg" href={repository}>
                <span aria-hidden="true">★</span> Star on GitHub
              </a>
              <a className="v3-btn v3-btn-ghost v3-btn-lg" href="#contribute">
                Contribute
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="pg-block" aria-label="Repository layout">
        <div className="v3-wrap">
          <Term scroll title="github.com/DevChiniwala/atlas · Apache-2.0">
            <span className="t-good">atlas/</span>
            {tree.map(([dir, note], i) => (
              <span key={dir}>
                {'\n' + (i === tree.length - 1 ? '└─ ' : '├─ ') + dir.padEnd(14)}
                <span className="t-dim">{note}</span>
              </span>
            ))}
          </Term>
        </div>
      </section>

      <section id="roadmap" className="v3-section" aria-labelledby="roadmap-title">
        <div className="v3-wrap">
          <div className="v3-head">
            <div>
              <span className="v3-kick">Roadmap</span>
              <h2 id="roadmap-title" className="v3-h2">
                Where ATLAS goes next.
              </h2>
            </div>
            <a className="v3-btn v3-btn-ghost" href={repository + '/blob/master/docs/ROADMAP.md'}>
              ROADMAP.md on GitHub →
            </a>
          </div>
          <div className="v3-grid-4 pg-roadmap">
            {roadmap.map(([when, title, text]) => (
              <div key={title}>
                <i aria-hidden="true" />
                <span className={`v3-tag ${when === 'now' ? 'v3-tag-good' : ''}`}>{when}</span>
                <h3 className="v3-h3" style={{ marginTop: 14 }}>
                  {title}
                </h3>
                <p className="v3-p" style={{ marginTop: 8, fontSize: 14 }}>
                  {text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="contribute" className="v3-section" aria-labelledby="contribute-title">
        <div className="v3-wrap v3-split">
          <div>
            <span className="v3-kick">Contribute</span>
            <h2 id="contribute-title" className="v3-h2" style={{ marginTop: 18 }}>
              From clone to passing tests.
            </h2>
            <p className="v3-lede" style={{ marginTop: 22 }}>
              Work on a focused branch from current master. Tests describe what users see, and every
              pull request runs the same checks.
            </p>
            <div className="v3-actions" style={{ marginTop: 28 }}>
              <a className="v3-btn v3-btn-ghost" href={repository + '/blob/master/CONTRIBUTING.md'}>
                Read CONTRIBUTING.md →
              </a>
            </div>
          </div>
          <Term title="Go 1.27.5 · Node 22.24.0 · pnpm 10.33.2">
            <span className="t-dim">$</span> git clone {repository} &amp;&amp; cd atlas{'\n'}
            <span className="t-dim">$</span> pnpm install --frozen-lockfile --ignore-scripts{'\n'}
            <span className="t-dim">$</span> pnpm demo{'\n'}
            <span className="t-dim">$</span> go test -race ./...{'\n'}
            <span className="t-dim">$</span> pnpm test{'\n'}
            <span className="t-dim">$</span> make lint
          </Term>
        </div>
      </section>

      <section className="v3-section" aria-labelledby="help-title">
        <div className="v3-wrap">
          <span className="v3-kick">Where to help</span>
          <h2 id="help-title" className="v3-h2" style={{ marginTop: 18 }}>
            Pick a part you know.
          </h2>
          <div className="v3-grid-4" style={{ marginTop: 48 }}>
            {areas.map(([tag, title, text, path]) => (
              <a className="v3-card pg-card v3-lift" key={title} href={repository + '/issues'}>
                <span className="v3-tag">{tag}</span>
                <h3 className="v3-h3">{title}</h3>
                <p className="v3-p">{text}</p>
                <p className="v3-mono v3-dim" style={{ fontSize: 12, marginTop: 14 }}>
                  {path}
                </p>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="v3-section" aria-labelledby="community-title">
        <div className="v3-wrap">
          <h2 id="community-title" className="v3-h2">
            Talk to the project.
          </h2>
          <div className="v3-grid-3" style={{ marginTop: 40 }}>
            <div className="v3-card pg-card">
              <h3 className="v3-h3">GitHub Discussions</h3>
              <p className="v3-p">Questions, ideas and show-and-tell.</p>
              <a
                className="v3-btn v3-btn-ghost"
                style={{ marginTop: 20 }}
                href={repository + '/discussions'}
              >
                Start a discussion
              </a>
            </div>
            <div className="v3-card pg-card">
              <h3 className="v3-h3">Issues</h3>
              <p className="v3-p">Bugs and feature requests, with issue forms to guide you.</p>
              <a
                className="v3-btn v3-btn-ghost"
                style={{ marginTop: 20 }}
                href={repository + '/issues/new/choose'}
              >
                Open an issue
              </a>
            </div>
            <div className="v3-card pg-card">
              <h3 className="v3-h3">Security reports</h3>
              <p className="v3-p">Private vulnerability reporting, never in public issues.</p>
              <a className="v3-btn v3-btn-ghost" style={{ marginTop: 20 }} href="/security/">
                How to report
              </a>
            </div>
          </div>
          <p className="v3-dim" style={{ marginTop: 24, fontSize: 13 }}>
            Everyone taking part follows the project&rsquo;s{' '}
            <a className="v3-link" href={repository + '/blob/master/CODE_OF_CONDUCT.md'}>
              code of conduct
            </a>
            .
          </p>
        </div>
      </section>
    </SitePage>
  );
}

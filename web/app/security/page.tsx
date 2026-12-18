import { publicMetadataFor } from '../../publication.mjs';
import { repository } from '../../release.mjs';
import { SitePage, Term } from '../site';
import '../pages.css';

export const metadata = { ...publicMetadataFor('/security/'), title: 'Security | atlas' };

const limits = [
  'cpus=1',
  'memory=512m',
  'pids-limit=64',
  'network=none',
  'read-only root',
  'user nobody',
  'tmpfs 256 MB',
  'image pinned by digest',
];

const local = [
  [
    '.git/atlas/ledger.sqlite',
    'Ledger stays in your repository',
    'Sessions, claims and receipts. No account and no cloud copy.',
  ],
  [
    '127.0.0.1:7431',
    'Loopback-only API',
    'The server rejects requests from other hosts and origins.',
  ],
  [
    '#token',
    'Token in the fragment',
    'The session token stays out of request URLs and server logs.',
  ],
  [
    'refs/heads/atlas/*',
    'Your worktree is untouched',
    'Candidates are built in private Git storage, not in your checkout.',
  ],
];

const rules = [
  [
    '01',
    'You approve what runs',
    'Checks, image and limits are pinned by a SHA-256 fingerprint. A changed policy has to be approved again before anything runs.',
  ],
  [
    '02',
    'It fails closed',
    'Unsupported input returns UNKNOWN. A timeout or a missing image ends as NOT_VERIFIED. Neither is ever a PASS.',
  ],
  [
    '03',
    'Nothing moves on a stale proof',
    'Landing re-checks both inputs and the target. If anything changed since the receipt, the ref stays where it was.',
  ],
];

export default function Security() {
  return (
    <SitePage current="/security/">
      <section className="v3-wrap pg-hero">
        <span className="v3-kick">Security</span>
        <div className="pg-hero-split">
          <h1 className="v3-h1">
            Sealed
            <br />
            <em>by default.</em>
          </h1>
          <p className="v3-lede">
            ATLAS runs checks on code that agents wrote, so it treats that code as untrusted: no
            network, a read-only root, nothing leaves your machine, and a clear &ldquo;not
            verified&rdquo; when it cannot be sure.
          </p>
        </div>
      </section>

      <section className="pg-block" aria-labelledby="sandbox-title">
        <div className="v3-wrap v3-split">
          <div
            className="v3-card pg-card"
            style={{ borderColor: 'color-mix(in srgb, #cbf833 40%, var(--line))' }}
          >
            <span className="v3-mono v3-accent">atlas-runner · sealed</span>
            <h2 id="sandbox-title" className="v3-h3">
              Merged candidate tree
            </h2>
            <p className="v3-p">
              Your approved checks run here, on exactly the tree that would land. Containers are
              defense in depth, not hostile multi-tenant isolation.
            </p>
            <div className="pg-tags">
              {limits.map((limit) => (
                <span key={limit} className="v3-tag v3-tag-good">
                  {limit}
                </span>
              ))}
            </div>
          </div>
          <div className="v3-grid-2">
            {local.map(([code, title, text]) => (
              <div className="v3-card pg-card" key={title}>
                <span className="v3-mono v3-dim" style={{ fontSize: 12 }}>
                  {code}
                </span>
                <h3 className="v3-h3">{title}</h3>
                <p className="v3-p">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="v3-section" aria-labelledby="rules-title">
        <div className="v3-wrap">
          <span className="v3-kick">How ATLAS decides</span>
          <h2 id="rules-title" className="v3-h2" style={{ marginTop: 18 }}>
            Three rules it never breaks.
          </h2>
          <div className="v3-grid-3" style={{ marginTop: 48 }}>
            {rules.map(([n, title, text]) => (
              <div className="v3-card pg-card" key={n}>
                <div className="v3-num v3-outline" style={{ fontSize: 64 }}>
                  {n}
                </div>
                <h3 className="v3-h3">{title}</h3>
                <p className="v3-p">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="v3-section" aria-labelledby="supply-title">
        <div className="v3-wrap v3-split">
          <div>
            <span className="v3-kick">Supply chain</span>
            <h2 id="supply-title" className="v3-h2" style={{ marginTop: 18 }}>
              Check every release yourself.
            </h2>
            <p className="v3-lede" style={{ marginTop: 22 }}>
              Each beta ships platform archives with SHA-256 checksums, a CycloneDX SBOM and GitHub
              build provenance tied to the exact source commit.
            </p>
          </div>
          <Term title="verify a download">
            <span className="t-dim"># compare against the published SHA256SUMS</span>
            {'\n'}
            <span className="t-dim">$</span> sha256sum &lt;archive&gt;
            {'\n'}
            <span className="t-dim"># confirm it was built from this repository</span>
            {'\n'}
            <span className="t-dim">$</span> gh attestation verify &lt;archive&gt; --repo
            DevChiniwala/atlas
          </Term>
        </div>
      </section>

      <section className="v3-section" aria-labelledby="limits-title">
        <div className="v3-wrap v3-split">
          <div>
            <span className="v3-kick">Honest limits</span>
            <h2 id="limits-title" className="v3-h2" style={{ marginTop: 18 }}>
              What ATLAS is not.
            </h2>
          </div>
          <div className="pg-faq" style={{ margin: 0 }}>
            <details open>
              <summary>Not a security certification</summary>
              <p className="v3-p">
                ATLAS is an early beta. A receipt shows what your policy ran, nothing more. Receipts
                are local hashed records, not identity signatures.
              </p>
            </details>
            <details>
              <summary>Not every language yet</summary>
              <p className="v3-p">Contract tracing covers TypeScript today.</p>
            </details>
            <details>
              <summary>Not a wall around Git</summary>
              <p className="v3-p">
                Anyone with direct Git access can bypass ATLAS. It gates the workflow you route
                through it.
              </p>
            </details>
            <details>
              <summary>Fixes go to the latest beta only</summary>
              <p className="v3-p">Upgrade to receive security fixes. Older betas stay published.</p>
            </details>
          </div>
        </div>
      </section>

      <section className="pg-cta v3-section" aria-labelledby="report-title">
        <div className="v3-wrap">
          <h2 id="report-title" className="v3-h2">
            Found a vulnerability?
          </h2>
          <p className="v3-lede" style={{ maxWidth: 620, margin: '20px auto 0' }}>
            Report it privately through GitHub, never in a public issue. The maintainer aims to
            acknowledge reports within three business days.
          </p>
          <div className="v3-actions">
            <a
              className="v3-btn v3-btn-lime v3-btn-lg"
              href={repository + '/security/advisories/new'}
            >
              Report privately on GitHub
            </a>
            <a className="v3-btn v3-btn-ghost v3-btn-lg" href="/docs/security/">
              Read the security model
            </a>
          </div>
        </div>
      </section>
    </SitePage>
  );
}

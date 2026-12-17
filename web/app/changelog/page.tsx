import { publicMetadataFor } from '../../publication.mjs';
import { repository } from '../../release.mjs';
import { SitePage } from '../site';
import '../pages.css';

export const metadata = { ...publicMetadataFor('/changelog/'), title: 'Changelog | atlas' };

const releases: {
  version: string;
  date: string;
  title: string;
  tags: string[];
  items: string[];
}[] = [
  {
    version: 'Unreleased',
    date: 'merged on master',
    title: 'Plain-text reports and a calmer cleanup',
    tags: ['Runtime', 'Dashboard'],
    items: [
      'doctor, preflight, verify and receipt show accept --text for a short, readable report.',
      'config explain shows whether your policy is approved, its check budgets and whether the image is available.',
      'Cleanup previews first and only deletes with --apply.',
      'The dashboard can reopen jobs and saved receipts, and all six sections fit on a phone.',
      'Median CLI preflight dropped from 29.0 s to 6.2 s in the Windows snapshot benchmark.',
    ],
  },
  {
    version: 'v0.1.0-beta.4',
    date: '11 December 2026',
    title: 'Safer policy setup',
    tags: ['Runtime', 'Security'],
    items: [
      'Policy setup refuses symlinked and junction paths, and keeps any policy you already have.',
      'Tasks report lifecycle updates, and CLI commands moved into focused files.',
      'Avoid atlas prune on beta.4, even with --dry-run; the next beta fixes it.',
    ],
  },
  {
    version: 'v0.1.0-beta.3',
    date: '10 December 2026',
    title: 'Codex runs end cleanly',
    tags: ['Runtime', 'Security'],
    items: [
      'Codex sessions close properly on cancel, on exit, or when the output is not valid JSON.',
      'Builds pin Go 1.27.5 and Node 22.24.0 after their December security releases.',
      'Private vulnerability reporting, issue forms and a pull request template are switched on.',
    ],
  },
  {
    version: 'v0.1.0-beta.2',
    date: '5 December 2026',
    title: 'Dependency security patches',
    tags: ['Security'],
    items: [
      'Patched published advisories in cross-spawn and minimatch.',
      'All five platform packages pass native checks.',
      'The website sends strict security headers and a content security policy.',
    ],
  },
  {
    version: 'v0.1.0-beta.1',
    date: '4 December 2026',
    title: 'First public beta',
    tags: ['Release'],
    items: [
      'Five packages for Linux, macOS and Windows.',
      'Each with SHA-256 checksums, a CycloneDX SBOM and GitHub build provenance.',
    ],
  },
];

export default function Changelog() {
  return (
    <SitePage current="/changelog/">
      <section className="v3-wrap pg-hero">
        <span className="v3-kick">Changelog</span>
        <div className="pg-hero-split">
          <h1 className="v3-h1">
            What changed,
            <br />
            <span className="v3-muted">in plain words.</span>
          </h1>
          <div>
            <p className="v3-p" style={{ fontSize: 16 }}>
              Each release in a few lines. Full notes, test runs and proof stay in the repository.
            </p>
            <div className="v3-actions" style={{ marginTop: 20 }}>
              <a className="v3-btn v3-btn-ghost" href={repository + '/blob/master/CHANGELOG.md'}>
                Full CHANGELOG.md
              </a>
              <a className="v3-btn v3-btn-ghost" href={repository + '/releases'}>
                GitHub Releases
              </a>
            </div>
          </div>
        </div>
      </section>
      <section
        className="v3-wrap"
        aria-label="Releases"
        style={{ paddingTop: 48, paddingBottom: 96 }}
      >
        {releases.map((release) => (
          <article className="pg-row" key={release.version}>
            <div>
              <div className={`v3-mono ${release.version === 'Unreleased' ? '' : 'v3-accent'}`}>
                {release.version}
              </div>
              <div className="v3-dim" style={{ fontSize: 13, marginTop: 4 }}>
                {release.date}
              </div>
            </div>
            <div>
              <h2 className="v3-h3" style={{ fontSize: 26 }}>
                {release.title}
              </h2>
              <div className="pg-tags">
                {release.tags.map((tag) => (
                  <span key={tag} className="v3-tag">
                    {tag}
                  </span>
                ))}
              </div>
              <ul>
                {release.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </section>
    </SitePage>
  );
}

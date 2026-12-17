import type { ReactNode } from 'react';
import { betaVersion, feedbackURL, releasePublished, repository } from '../release.mjs';
import { Header, Logo } from './components';

const columns: [string, [string, string][]][] = [
  [
    'Product',
    [
      ['Integrations', '/integrations/'],
      ['Benchmarks', '/benchmarks/'],
      ['Security', '/security/'],
      ['Live demo', '/demo/'],
    ],
  ],
  [
    'Developers',
    [
      ['Docs', '/docs/'],
      ['Quickstart', '/docs/getting-started/'],
      ['Install', '/downloads/'],
      ['Changelog', '/changelog/'],
    ],
  ],
  [
    'Open source',
    [
      ['GitHub', repository],
      ['Roadmap', '/open-source/#roadmap'],
      ['Contributing', '/open-source/#contribute'],
      ['Give feedback', feedbackURL],
    ],
  ],
  [
    'Company',
    [
      ['Manifesto', '/manifesto/'],
      ['Atlas for teams', '/teams/'],
      ['Report a vulnerability', repository + '/security/advisories/new'],
      ['Third-party notices', '/third-party-notices.txt'],
    ],
  ],
];

export function SiteFooter() {
  return (
    <footer className="v3-footer">
      <div className="v3-wrap">
        <div className="v3-foot-grid">
          <div>
            <Logo />
            <p className="v3-p" style={{ fontSize: 14, maxWidth: 280, marginTop: 14 }}>
              Open-source integration checks for coding agents. Runs on your machine.
            </p>
          </div>
          {columns.map(([title, links]) => (
            <div key={title}>
              <h2>{title}</h2>
              {links.map(([name, href]) => (
                <a key={name} className="v3-fl" href={href}>
                  {name}
                </a>
              ))}
            </div>
          ))}
        </div>
        <div className="v3-status">
          <span>
            <span className="v3-dot" aria-hidden="true" />
            {releasePublished()
              ? `v${betaVersion} is the latest beta`
              : `Candidate v${betaVersion}`}
          </span>
          <span>Apache-2.0</span>
          <span>Runs on 127.0.0.1</span>
        </div>
      </div>
    </footer>
  );
}

export function SitePage({ current, children }: { current?: string; children: ReactNode }) {
  return (
    <>
      <Header current={current} />
      <main id="main" className="v3">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}

export function Term({
  title,
  scroll,
  children,
}: {
  title?: string;
  scroll?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={scroll ? 'v3-term v3-term-scroll' : 'v3-term'}>
      <div className="v3-term-bar">
        <i />
        <i />
        <i />
        {title && <span style={{ marginLeft: 6 }}>{title}</span>}
      </div>
      <pre tabIndex={scroll ? 0 : undefined}>{children}</pre>
    </div>
  );
}

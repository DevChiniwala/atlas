import { Header } from '../components';
import { SiteFooter } from '../site';
import type { ReactNode } from 'react';
export const guideLinks = [
  ['Getting started', 'getting-started'],
  ['Concepts', 'concepts'],
  ['CLI', 'cli'],
  ['Integrations', 'integrations'],
  ['OpenCrawl', 'opencrawl'],
  ['Security', 'security'],
];
export default function Guide({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <>
      <Header />
      <main id="main" className="docs">
        <span className="eyebrow">ATLAS / BETA CANDIDATE</span>
        <h1>{title}</h1>
        <p className="lead">{description}</p>
        <nav className="docs-subnav" aria-label="Guide pages">
          <a href="/docs/">API and configuration</a>
          {guideLinks.map(([label, slug]) => (
            <a key={slug} href={`/docs/${slug}/`}>
              {label}
            </a>
          ))}
        </nav>
        {children}
        <p className="guide-callout">
          Local-first. No model credentials are needed for preflight or the deterministic fixture.
          See Downloads for publication status and runtime requirements.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}

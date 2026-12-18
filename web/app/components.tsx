'use client';
import { useEffect, useRef, useState } from 'react';
export function Logo() {
  return (
    <a href="/" className="wordmark" aria-label="atlas home">
      <svg viewBox="0 0 64 40" aria-hidden="true">
        <path
          d="M6 2h21c4 0 6 1 9 4l15 13-9 9-17-14H6zM0 39l10-13c2-3 4-4 8-4h9q3 0 5 3h-3L16 39z"
          fill="currentColor"
        />
        <path d="M20 39l13-13h22L45 37q-2 2-6 2z" fill="currentColor" />
        <path d="M40 26l9-11q1-1 3-1h12l-9 11q-1 1-3 1z" fill="var(--lime)" />
      </svg>
      atlas
    </a>
  );
}
export function Theme() {
  const [light, setLight] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem('atlas-theme');
      if (saved === 'light' || saved === 'dark') document.documentElement.dataset.theme = saved;
    } catch {}
    const sync = () => setLight(document.documentElement.dataset.theme === 'light');
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);
  return (
    <button
      className="theme"
      aria-label="Toggle light and dark theme"
      onClick={() => {
        const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
        document.documentElement.dataset.theme = next;
        try {
          localStorage.setItem('atlas-theme', next);
        } catch {}
      }}
    >
      {light ? '◐ Dark' : '◑ Light'}
    </button>
  );
}
const github = 'https://github.com/DevChiniwala/atlas';
const productLinks = [
  ['Integrations', '/integrations/', 'Claude Code, Codex and any MCP client'],
  ['Benchmarks', '/benchmarks/', 'How ATLAS is measured, with the raw results'],
  ['Security', '/security/', 'The sealed verifier and what stays local'],
  ['Live demo', '/demo/', 'Replay a contract break step by step'],
];
const mainLinks = [
  ['Docs', '/docs/'],
  ['Open source', '/open-source/'],
  ['Teams', '/teams/'],
  ['Changelog', '/changelog/'],
];
export function Header({ current }: { landing?: boolean; current?: string } = {}) {
  const menu = useRef<HTMLDialogElement>(null);
  return (
    <header className="v3-topbar">
      <div className="v3-nav">
        <Logo />
        <nav className="v3-links" aria-label="Main navigation">
          <details className="v3-product">
            <summary>
              Product
              <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                <path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </summary>
            <div>
              {productLinks.map(([name, href, note]) => (
                <a key={href} href={href}>
                  <b>{name}</b>
                  <small>{note}</small>
                </a>
              ))}
            </div>
          </details>
          {mainLinks.map(([name, href]) => (
            <a
              key={href}
              className="v3-nl"
              href={href}
              aria-current={current === href ? 'page' : undefined}
            >
              {name}
            </a>
          ))}
        </nav>
        <span className="v3-sep" aria-hidden="true" />
        <Theme />
        <a className="v3-btn v3-btn-ghost v3-star" href={github}>
          <span aria-hidden="true">★</span> Star on GitHub
        </a>
        <a className="v3-btn v3-btn-lime" href="/downloads/" style={{ marginLeft: 6 }}>
          Install
        </a>
        <button className="v3-menu-button theme" onClick={() => menu.current?.showModal()}>
          Menu
        </button>
      </div>
      <dialog ref={menu} className="v3-menu-dialog" aria-label="Site navigation">
        <button className="theme" autoFocus onClick={() => menu.current?.close()}>
          Close menu
        </button>
        <nav aria-label="Mobile navigation">
          {[
            ['Home', '/'],
            ...productLinks.map(([name, href]) => [name, href]),
            ...mainLinks,
            ['Install', '/downloads/'],
            ['Sample dashboard', '/dashboard/?sample=1'],
            ['GitHub', github],
          ].map(([name, href]) => (
            <a key={name} href={href} onClick={() => menu.current?.close()}>
              {name}
            </a>
          ))}
          <Theme />
        </nav>
      </dialog>
    </header>
  );
}
export function Demo() {
  const [enabled, setEnabled] = useState(true);
  return (
    <div className="terminal">
      <div className="terminal-top">
        <span>
          <i /> auth-contract / deterministic fixture
        </span>
        <span className="muted">SIMULATION</span>
      </div>
      <div className="switch" aria-label="Integration comparison">
        <button aria-pressed={!enabled} onClick={() => setEnabled(false)}>
          Without ATLAS
        </button>
        <button aria-pressed={enabled} onClick={() => setEnabled(true)}>
          With ATLAS
        </button>
      </div>
      <div className="terminal-body" aria-live="polite">
        <div className="command">
          ${' '}
          {enabled
            ? 'atlas preflight agent/auth agent/client'
            : 'git merge agent/auth agent/client'}
        </div>
        <div className="term-row">
          <span>agent/auth</span>
          <span className="good">✓ typecheck passed</span>
        </div>
        <div className="term-row">
          <span>agent/client</span>
          <span className="good">✓ typecheck passed</span>
        </div>
        <div className="term-row">
          <span>Git merge</span>
          <span className="good">✓ no textual conflict</span>
        </div>
        <div className="divider" />
        {enabled ? (
          <>
            <p className="bad">× CONTRACT_BREAK</p>
            <pre>
              {
                'auth.ts       − userId: string\n              + subjectId: string\nconsumer.ts   → response.userId'
              }
            </pre>
            <p className="muted">The consumer still depends on the removed contract.</p>
            <div className="outcome">
              Integration blocked <span>FAIL</span>
            </div>
          </>
        ) : (
          <>
            <p className="bad">× Combined typecheck failed</p>
            <pre>{"Property 'userId' does not exist\non type 'AuthResponse'."}</pre>
            <p className="muted">A clean Git merge did not establish compatibility.</p>
            <div className="outcome">
              Failure found after combining <span>NO GATE</span>
            </div>
          </>
        )}
      </div>
      <p className="terminal-foot">
        Illustrative replay of the automated fixture. No agents or model calls run here.
      </p>
    </div>
  );
}

import { publicMetadataFor } from '../../publication.mjs';
import { repository } from '../../release.mjs';
import { SitePage } from '../site';
import '../pages.css';

export const metadata = { ...publicMetadataFor('/manifesto/'), title: 'Manifesto | atlas' };

const principles = [
  [
    'Proof over promises.',
    '“Tests pass” is a claim. A receipt is evidence: the inputs, the exact tree, the checks and the result, written down where anyone can read it.',
  ],
  [
    'Your code, your machine.',
    'ATLAS runs where your code already lives. The ledger sits in your repository, the verifier has no network, and there is no account to make.',
  ],
  [
    'Open by default.',
    'A tool that decides what reaches main should be one you can read. ATLAS is Apache-2.0, and its roadmap and benchmarks are public.',
  ],
  [
    'Say UNKNOWN.',
    'A gate that guesses is worse than no gate. When ATLAS cannot be sure, it says so, keeps the gate closed, and tells you why.',
  ],
  [
    'Agents are teammates.',
    'They should say what they will touch, pass the same checks as everyone else, and leave a trail. ATLAS holds people and agents to the same bar.',
  ],
];

export default function Manifesto() {
  return (
    <SitePage current="/manifesto/">
      <section className="pg-essay pg-hero">
        <span className="v3-kick">Manifesto</span>
        <h1 className="v3-h1" style={{ marginTop: 24, fontSize: 'clamp(48px, 7vw, 104px)' }}>
          Agents got fast.
          <br />
          <em>Integration didn&rsquo;t.</em>
        </h1>
        <p>
          One developer used to mean one branch at a time. Now one developer can start three agents
          before lunch, and each one comes back saying the tests pass.
        </p>
        <p>
          They are usually right about their own branch. The trouble starts when the branches meet.
          One agent renames a field. Another starts reading it. Git merges both without a conflict,
          and main stops building.
        </p>
        <p>
          The answer isn&rsquo;t fewer agents. It&rsquo;s a better gate. That is why we are building
          ATLAS.
        </p>
      </section>

      <section
        className="v3-wrap"
        aria-label="Principles"
        style={{ maxWidth: 1040, paddingTop: 56 }}
      >
        {principles.map(([title, text], i) => (
          <div className="pg-principle" key={title}>
            <div className="v3-num v3-outline" aria-hidden="true">
              {String(i + 1).padStart(2, '0')}
            </div>
            <div>
              <h2 className="v3-h2">{title}</h2>
              <p className="v3-lede">{text}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="pg-essay" style={{ padding: '96px 32px 128px' }}>
        <p style={{ marginTop: 0 }}>
          ATLAS is early, and open source. If you run more than one agent, try it, break it, and
          tell us what you find.
        </p>
        <div className="v3-actions" style={{ marginTop: 36 }}>
          <a className="v3-btn v3-btn-lime v3-btn-lg" href="/downloads/">
            Install Atlas
          </a>
          <a className="v3-btn v3-btn-ghost v3-btn-lg" href={repository}>
            Star on GitHub
          </a>
        </div>
        <p className="v3-mono v3-dim" style={{ fontSize: 13 }}>
          The ATLAS project
        </p>
      </section>
    </SitePage>
  );
}

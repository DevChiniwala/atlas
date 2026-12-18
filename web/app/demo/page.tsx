import { publicMetadataFor } from '../../publication.mjs';
import { Header } from '../components';
import { feedbackURL } from '../../release.mjs';
import HeroPreview from '../experience/HeroPreview';
import ProductLab from '../experience/ProductLab';
import '../marketing.css';
import '../atlas-experience.css';
import { SiteFooter } from '../site';

export const metadata = publicMetadataFor('/demo/');

export default function Page() {
  return (
    <>
      <Header landing />
      <main id="main" className="atlas-experience atlas-guided-demo">
        <div className="experience-wrap">
          <div className="experience-demo-heading">
            <div>
              <span className="experience-eyebrow">Guided demo / AuthResponse</span>
              <h1>
                Replay a clean merge
                <br />
                that breaks the build.
              </h1>
              <p>
                Step through two coding agents changing the same contract, then see what it takes to
                verify the repair.
              </p>
            </div>
            <a className="experience secondary-action" href="/dashboard/?sample=1">
              Open sample dashboard
            </a>
          </div>
          <ProductLab deepLink />
          <details className="lab-advanced">
            <summary>Open advanced inspection</summary>
            <HeroPreview />
          </details>
          <div className="experience-demo-footer">
            <p>
              This is a deterministic fixture. No agents, tests, or repository actions run in the
              browser.
            </p>
            <a className="experience-link" href="/docs/getting-started/">
              Run the local fixture
            </a>
            <a className="experience-link" href={feedbackURL}>
              Give feedback on GitHub
            </a>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

import { publicMetadataFor } from "../../publication.mjs";
import { Header } from "../components";
import HeroPreview from "../experience/HeroPreview";
import "../marketing.css";
export const metadata = publicMetadataFor("/demo/");
export default function Page() {
  return (
    <>
      <Header />
      <main id="main" className="demo-page">
        <span className="eyebrow">INTERACTIVE EXAMPLE</span>
        <h1>
          Two passing agents.
          <br />
          One failing integration.
        </h1>
        <p>
          This deterministic illustration runs no agents, tests or repository
          actions in your browser.
        </p>
        <HeroPreview />
      </main>
    </>
  );
}

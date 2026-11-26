import { publicMetadataFor } from "../../publication.mjs";
import Guide from "../docs/Guide";
export const metadata = {
  ...publicMetadataFor("/integrations/"),
  title: "ATLAS integrations",
};
export default function Page() {
  return (
    <Guide
      title="Built around your tools."
      description="Use native Git, local verification and optional agent adapters."
    >
      <h2>Available locally</h2>
      <p>
        Git branch inspection, TypeScript contract analysis, the SQLite ledger
        and approved Docker verification work without model API keys.
      </p>
      <h2>Provider adapters / preview</h2>
      <p>
        Claude Code repo-local hooks and explicit Codex subprocess execution
        normalize metadata. Both have offline parser/subprocess tests; neither
        claims unbypassable write interception.
      </p>
      <a href="/docs/integrations/">Read setup and capability limits</a>
      <h2>OpenCrawl / optional</h2>
      <p>
        Discovered MCP tools can supply untrusted prior context. Real
        authenticated deployments remain unverified.
      </p>
      <a href="/docs/opencrawl/">Read privacy and discovery behavior</a>
      <h2>Local dashboard</h2>
      <p>
        Run atlas open to connect to your ledger. The website's disconnected
        dashboard uses clearly labeled fixtures.
      </p>
      <a href="/dashboard/">Explore the dashboard</a>
    </Guide>
  );
}

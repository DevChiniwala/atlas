import { publicMetadataFor } from "../../../publication.mjs";
import Guide from "../Guide";
export const metadata = {
  ...publicMetadataFor("/docs/opencrawl/"),
  title: "Context is supporting evidence.",
};
export default function Page() {
  return (
    <Guide
      title={"Context is supporting evidence."}
      description={
        "OpenCrawl is optional. Its messages never authorize integration."
      }
    >
      <h2>Explicit connection</h2>
      <pre>{"atlas connect opencrawl ENDPOINT"}</pre>
      <p>
        Provide a real endpoint and, if needed, the credential through the
        process environment variable <code>ATLAS_OPENCRAWL_TOKEN</code>. Do not
        commit credentials or put them in command arguments. The probe does not
        persist credentials.
      </p>
      <h2>Runtime discovery</h2>
      <p>
        The connector discovers MCP tools and validates supported input shapes.
        Unknown required fields are refused rather than guessed. HTTPS is
        required for remote endpoints; loopback HTTP supports local testing.
      </p>
      <h2>Privacy and availability</h2>
      <p>
        Core preflight and verification run without OpenCrawl. Search snippets
        are bounded, redacted and labeled untrusted. Board posting requires
        explicit authorization and a supported discovered tool. No session
        capture or automatic uploads are enabled.
      </p>
      <h2>What has been checked</h2>
      <p>
        Offline mocks exercise discovery, schema differences, injected
        instructions, authentication denial, rate limits, delays and oversized
        responses. Real authenticated OpenCrawl connectivity is unverified.
      </p>
    </Guide>
  );
}

import { publicMetadataFor } from "../../../publication.mjs";
import Guide from "../Guide";
export const metadata = {
  ...publicMetadataFor("/docs/cli/"),
  title: "Inspect. Verify. Land.",
};
export default function Page() {
  return (
    <Guide
      title={"Inspect. Verify. Land."}
      description={
        "Commands operate on explicit local repositories and immutable branch snapshots."
      }
    >
      <h2>Read-only inspection</h2>
      <pre>
        {
          "atlas doctor\natlas --repo /path/to/repo status\natlas --repo /path/to/repo inspect --branch agent/a\natlas --repo /path/to/repo preflight agent/a agent/b\natlas --repo /path/to/repo graph\natlas --repo /path/to/repo graph affected auth.ts AuthResponse"
        }
      </pre>
      <h2>Approved execution</h2>
      <pre>
        {
          "atlas --repo /path/to/repo config approve --accept-execution\natlas --repo /path/to/repo verify agent/a agent/b\natlas --repo /path/to/repo receipt show ID\natlas --repo /path/to/repo land --receipt ID --target refs/heads/atlas/staging"
        }
      </pre>
      <p>
        Review the complete policy first. The approval belongs to its hash;
        editing the policy invalidates approval. Never replace receipt ID with
        an unrelated run.
      </p>
      <h2>Exit codes</h2>
      <dl>
        <dt>0</dt>
        <dd>
          Operation completed; preflight has no detected conflict, not landing
          authorization.
        </dd>
        <dt>1</dt>
        <dd>Conflict, failed verification or refused landing.</dd>
        <dt>2</dt>
        <dd>Invalid invocation or configuration.</dd>
        <dt>3</dt>
        <dd>UNKNOWN analysis or NOT_VERIFIED gate.</dd>
        <dt>4</dt>
        <dd>Execution or environment failure.</dd>
      </dl>
      <h2>Recovery</h2>
      <p>
        <code>atlas recover</code> is a dry-run report. Inspect its output
        before explicitly applying cleanup. Recovery does not move refs or turn
        incomplete execution into a passing receipt.
      </p>
    </Guide>
  );
}

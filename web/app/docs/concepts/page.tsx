import { publicMetadataFor } from "../../../publication.mjs";
import Guide from "../Guide";
export const metadata = {
  ...publicMetadataFor("/docs/concepts/"),
  title: "Understand the evidence.",
};
export default function Page() {
  return (
    <Guide
      title={"Understand the evidence."}
      description={
        "A clean merge, a passing branch and a verified combined tree are different claims."
      }
    >
      <h2>Git is the source of truth</h2>
      <p>
        ATLAS resolves branch refs to immutable commits, computes the candidate
        tree, and preserves the active checkout. Uncommitted changes are not
        silently substituted for committed branch inputs.
      </p>
      <h2>Contract evidence</h2>
      <p>
        The TypeScript worker binds symbols and consumer references. A renamed
        exported field can break a caller in another file even when Git reports
        no textual conflict. Unsupported projects produce UNKNOWN, not an
        assurance of compatibility.
      </p>
      <h2>Temporal graph</h2>
      <p>
        Sessions link through changesets to versioned symbols and dependency
        edges. Decisions can become potentially stale when referenced signatures
        change. The dashboard shows recorded provenance; proximity alone never
        creates an edge.
      </p>
      <h2>Receipts and landing</h2>
      <p>
        Verification binds all required checks to the candidate tree, input
        commits, approved policy and execution image. PASS is evidence for those
        checks only. Landing separately checks freshness and atomically updates
        an ATLAS staging ref with an expected-old-OID precondition.
      </p>
      <h2>Advisory coordination</h2>
      <p>
        Tasks, intents and local leases help agents avoid contradictory work.
        Chat, hooks and remote memories cannot override the deterministic
        landing checks.
      </p>
    </Guide>
  );
}

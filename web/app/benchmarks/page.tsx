import { publicMetadataFor } from "../../publication.mjs";
import Guide from "../docs/Guide";
export const metadata = {
  ...publicMetadataFor("/benchmarks/"),
  title: "ATLAS benchmark methodology",
};
export default function Page() {
  return (
    <Guide
      title="Evidence before claims."
      description="A small reproducible synthetic corpus, not a productivity promise."
    >
      <h2>Historical corpus</h2>
      <p>
        The November 24, 2026 run used 20 deterministic TypeScript fixtures: 10
        labeled conflicts and 10 compatible controls. It detected the 10
        conflicts with zero false positives on these controls. Each branch
        passed its isolated typecheck; all combinations were deliberately
        Git-clean and cross-file.
      </p>
      <h2>Current benchmark</h2>
      <p>
        Version 2 has 24 generated fixtures, including independent features,
        textual conflict, an already-broken branch and unsupported
        configuration. It measures Git and path overlap, retains compiler
        evidence and supports real container verification with explicit image
        consent. Unknown outcomes remain visible. See docs/BENCHMARKS.md for
        commands and interpretation.
      </p>
      <h2>Reproduce</h2>
      <pre>
        {
          "pnpm install --frozen-lockfile --ignore-scripts\ngo build -o bin/atlas ./cmd/atlas\npnpm bench"
        }
      </pre>
      <p>
        Windows: use bin/atlas.exe. Raw sources, input/tree OIDs,
        classifications, command records and timing observations are written to
        docs/evidence/benchmark-latest.json. Historical version 1 data remains
        in docs/evidence/benchmark.json.
      </p>
      <h2>Environment and limitations</h2>
      <p>
        The recorded environment was Windows x64, Node 22.23.4 and AMD Ryzen 7
        7435HS. There was one observation per fixture. This designed corpus
        cannot estimate real-world precision, throughput or agent productivity.
      </p>
      <p>
        Git-only and file-overlap checks detect none of these deliberately
        selected cases. That is a property of this corpus, not a universal
        comparison. Actual container verification is exercised separately by the
        two-case Docker demo. Version 2 additionally records actual
        combined-tree receipts when an approved local verifier image is
        explicitly selected.
      </p>
      <h2>Not measured</h2>
      <p>
        No real-agent productivity, provider cost savings, OpenCrawl improvement
        or statistically controlled performance advantage is claimed.
      </p>
    </Guide>
  );
}

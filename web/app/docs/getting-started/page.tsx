import { publicMetadataFor } from "../../../publication.mjs";
import Guide from "../Guide";
export const metadata = {
  ...publicMetadataFor("/docs/getting-started/"),
  title: "Run your first integration.",
};
export default function Page() {
  return (
    <Guide
      title={"Run your first integration."}
      description={
        "Build the source or use a published package, inspect a conflict offline, then explicitly enable container verification."
      }
    >
      <h2>1. Build the local tools</h2>
      <p>
        Use Go 1.27.5, Node 22.24.0 and pnpm 10.33.2. Git must support
        merge-tree --write-tree. Published packages need Node and pnpm but do
        not need Go. Check <a href="/downloads/">Downloads</a> for beta
        availability.
      </p>
      <pre>
        {
          "pnpm install --frozen-lockfile --ignore-scripts\ngo build -o bin/atlas ./cmd/atlas\n./bin/atlas doctor\npnpm --filter @atlas/web build"
        }
      </pre>
      <p>
        Windows: build <code>bin/atlas.exe</code> and use that executable. These
        commands run from the repository root.
      </p>
      <h2>2. Inspect the offline scenario</h2>
      <pre>{"pnpm demo"}</pre>
      <p>
        The generated repositories contain two individually compatible branches.
        One combined candidate breaks AuthResponse; the other retains the old
        field. Without an execution image, verification correctly reports
        NOT_VERIFIED.
      </p>
      <h2>3. Run actual checks</h2>
      <p>
        Build the verifier locally, pin its immutable image ID, then run the
        fixture again. No model calls are made.
      </p>
      <pre>
        {
          'docker build -f scripts/verifier.Dockerfile -t atlas-verifier:dev .\n# PowerShell\n$env:ATLAS_TEST_IMAGE = docker image inspect atlas-verifier:dev --format "{{.Id}}"\npnpm demo'
        }
      </pre>
      <p>
        On POSIX shells use{" "}
        <code>
          export ATLAS_TEST_IMAGE=$(docker image inspect atlas-verifier:dev
          --format '&#123;&#123;.Id&#125;&#125;')
        </code>
        . The fixture approves only its generated repository policy.
      </p>
      <h2>4. Open your project</h2>
      <pre>
        {
          "./bin/atlas --repo /path/to/repo init\n./bin/atlas --repo /path/to/repo preflight agent/a agent/b\n./bin/atlas --repo /path/to/repo open"
        }
      </pre>
      <p>
        Open the local token URL printed by the last command. Keep it private.
        Review your own policy before approval and verification.
      </p>
    </Guide>
  );
}

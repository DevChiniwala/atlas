# atlas

<img src="web/public/icon.svg" width="64" height="64" alt="atlas merged-path mark" />

**Parallel agents. One verified result.**

Beta.4 is the declared version for the reviewed initialization, task, diagnostic
and React runtime fixes. [GitHub Releases](https://github.com/DevChiniwala/atlas/releases)
is authoritative for publication and exact-source provenance; local builds alone
do not publish a release. At this source cut, beta.3/source 83f4d80 and Site 6 are
the last recorded publication.

**ATLAS v0.1.0-beta.3 — runtime and security update.**
The [published beta.3](https://github.com/DevChiniwala/atlas/releases/tag/v0.1.0-beta.3)
has verified downloads, checksums and exact-source provenance. All five actual
published native packages pass their static/mock checks, including both linked
CLI version spellings. The public website now links these packages; its actual
97-asset integrity and browser checks pass. Exact evidence and scope are recorded
in [implementation status](docs/IMPLEMENTATION_STATUS.md).
Beta.3 fixes bounded Codex stream handling and linked CLI versions, pins
Go 1.27.5 / Node 22.24.0 and retains the patched Windows spawn/matcher dependencies.
See the [runtime update and limits](docs/RUNTIME_UPDATE_2026-12-10.md).
[GitHub Releases](https://github.com/DevChiniwala/atlas/releases) is authoritative
for publication, assets and provenance; a local build does not publish a release. Existing
[beta.1 assets](https://github.com/DevChiniwala/atlas/releases/tag/v0.1.0-beta.1)
retain their original affected Node lockfile and a public security note. Read the
[security update](docs/SECURITY_UPDATE_2026-12-05.md) before using those packages.
Their earlier native/provenance results do not clear the dependency advisory.

The [public website and fixture dashboard](https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site)
are live. To repeat the explicitly online, anonymous hosted checks after installing
development dependencies, run `node scripts/hosted-smoke.mjs`. Reports/screenshots
go under ignored `dist/`; core tests remain offline. Actual hosting controls and
provider/platform limits are recorded in [implementation status](docs/IMPLEMENTATION_STATUS.md).

Benchmark v2 now measures 24 synthetic cases with real Git/path baselines,
compiler evidence and optional approved container receipts. Run `pnpm bench`;
see [methodology and limits](docs/BENCHMARKS.md) and the current
[release acceptance audit](docs/RELEASE_AUDIT.md).

Optional board delivery reconciliation now has offline previews, explicit
bounded-read consent and untrusted observations without retry/state promotion.
See the [board guide](docs/BOARD_NOTIFICATIONS.md); `node scripts/board-smoke.mjs`
exercises all 16 publication/read checks against a local mock, without credentials.

ATLAS detects incompatible TypeScript changes across Git branches and verifies their combined code before an explicit staging-ref update. This is an early beta with a tested offline core. See [implementation status and limitations](docs/IMPLEMENTATION_STATUS.md).

## Build and try it locally

Prerequisites: Git with `merge-tree --write-tree`, Go 1.27.5, Node 22.24.0, pnpm 10.33.2. Source and beta packages are public. Install dependencies once; preflight and the fixture then work offline without providers or API keys. Start in the source checkout; extracted runtime packages do not require Go.

```sh
git clone https://github.com/DevChiniwala/atlas.git
cd atlas
pnpm install --frozen-lockfile --ignore-scripts
go build -o bin/atlas ./cmd/atlas
./bin/atlas doctor
pnpm demo
```

On Windows, build `bin/atlas.exe` and invoke `.\bin\atlas.exe`. The demo chooses the platform executable automatically. Keep the binary in `bin/`: it finds the trusted analyzer and adapters relative to that location. Development archives can be built as described below; Node and the pinned production dependencies remain required.

The demo creates disposable repositories. Both branches typecheck separately; one renames `AuthResponse.userId` while the other introduces a reference to the old field. Git merges cleanly. ATLAS reports `CONTRACT_BREAK` with compiler locations. A compatible control reports `NO_DETECTED_CONFLICT`. Without an approved verifier image, the gate remains `NOT_VERIFIED`.

## Verify the exact candidate

Keep `.atlas/config.json` a regular local file in a real `.atlas` directory.
Policy reads reject links/reparse points and special files, enforce a 64 KiB
limit and refuse detected identity or metadata changes during reading.

Docker is optional for static analysis, required for execution. Building the fixture image downloads pinned Go/Node bases; subsequent verification uses its local immutable image ID, never pulls, and never falls back to host execution. Native Windows uses Docker Desktop's Linux engine; Linux and macOS also require a local Linux container engine. Git blobs stream into container tmpfs, preserving binary bytes and executable modes without a host bind mount. Upgrading requires rebuilding the verifier image and explicitly approving its new policy digest; old receipts remain readable but must be reverified before landing.

```sh
docker build -f scripts/verifier.Dockerfile -t atlas-verifier:dev .
ATLAS_TEST_IMAGE=$(docker image inspect atlas-verifier:dev --format '{{.Id}}') ATLAS_EVIDENCE_FILE=docs/evidence/offline-demo.json pnpm demo
```

PowerShell equivalent after building the image:

```powershell
$env:ATLAS_TEST_IMAGE = docker image inspect atlas-verifier:dev --format '{{.Id}}'
$env:ATLAS_EVIDENCE_FILE = 'docs/evidence/offline-demo.json'
pnpm demo
```

The container demo checks both branches and their combination, rejects failed and stale receipts, and lands the accepted control to a fixture's `refs/heads/atlas/staging` using compare-and-swap. It never lands into your active checkout.

For your own repository:

```sh
./bin/atlas --repo /path/to/project init
./bin/atlas --repo /path/to/project preflight agent/a agent/b
```

Review `.atlas/config.json` and the [policy documentation](docs/PROTOCOL.md) before approving execution. `init` deliberately creates an incomplete, unapproved policy. A clean textual merge or static report never constitutes a verification receipt.

The analyzer supports repository-root `tsconfig.json` with local JSON inheritance,
file selection and local aliases. Its report lists the exact selected program and
configuration hashes. Local project-reference solutions are freshly compiled in
memory with per-project options and original-source consumer evidence. Missing
references, ambiguous source mappings and unavailable snapshot configuration/types
remain UNKNOWN. See [supported TypeScript scope](docs/TYPESCRIPT_ANALYZER.md).
After building the verifier image, `node scripts/demo.mjs --project-config` runs
the inherited-config/alias fixture with the same `ATLAS_TEST_IMAGE` environment
used above; without an image its execution gate remains NOT_VERIFIED.
`node scripts/demo.mjs --project-references` exercises transitive referenced
projects, a real candidate `tsc --build` and rejection after a consumer project
is dropped from the selected solution. For execution, these modes require an image containing
the current trusted ATLAS runner, not merely a matching mutable tag name.
`node scripts/demo.mjs --snapshot-packages` adds original synthetic config/type
packages tracked in its disposable Git repositories. The analyzer resolves only
snapshot packages, records versions and TypeScript/JSON content fingerprints, and
refuses missing or inconsistent evidence. A local install alone is not analyzed.
Use the explicit, preview-pinned [dependency import workflow](docs/DEPENDENCY_IMPORT.md)
to capture selected local declarations/configs with license texts, then review
and commit the bundle. `node scripts/demo.mjs --imported-packages` exercises that
workflow and removes its original installation before analysis/verification.
Automatic importing, network installation and lockfile reconstruction are absent.

## Temporal graph and coordination

Optional [board notifications](docs/BOARD_NOTIFICATIONS.md) use offline receipt
previews, discovery-only preparation and a separate exact-hash publish command
with explicit workspace visibility consent. No automatic posts or agent
registration occur. Test the complete flow without credentials using
`node scripts/board-smoke.mjs`; its local mock acknowledgment cannot authorize
unverified integration.

Optional history retrieval is explicit: `context preview` shows a task/symbol
query, and `context fetch` requires sharing consent plus its exact preview hash.
`preflight --context-task TASK_ID` attaches cached untrusted evidence offline;
history never authorizes verification or landing. Setup, scopes, deletion and
limitations: [OpenCrawl guide](docs/OPENCRAWL.md). Try its entire local mock flow
without credentials using `node scripts/context-smoke.mjs` after building the CLI.

Verification records a temporal graph of committed contracts and dependencies through the same transaction for CLI, API and MCP. Provider metadata associates observed sessions with exact branch heads. The graph represents analyzed snapshots; it does not claim complete agent liveness or cover uncommitted edits. Incomplete checks never produce compatible decisions or passing coverage.

```sh
./bin/atlas --repo /path/to/project graph                      # full graph view
./bin/atlas --repo /path/to/project graph affected src/auth.ts AuthService  # which agents depend on this contract
./bin/atlas --repo /path/to/project graph stale                # decisions referencing changed signatures
./bin/atlas --repo /path/to/project graph coverage src/auth.ts AuthService  # which receipts cover this symbol
./bin/atlas --repo /path/to/project inspect --branch agent/a   # branch-scoped graph view
./bin/atlas --repo /path/to/project prune --older-than 30      # delete old events (default 30 days)
```

Coordination claims are advisory and lease-bound: an agent holding an active claim on a scope blocks other agents from publishing intents on that scope until the lease expires.

## Cross-platform build

```sh
node scripts/build.mjs                           # Linux/macOS amd64+arm64; Windows amd64
ATLAS_GO=/path/to/go node scripts/build.mjs      # explicit Go path
```

Binaries are output to `dist/` with checksums, source commit and dirty-state metadata in `manifest.json`. Set `ATLAS_VERSION` to override the version string. Build the static dashboard before creating packages:

```sh
pnpm --filter @atlas/web build
node scripts/licenses.mjs
node scripts/package.mjs
node scripts/package-smoke.mjs
```

All five verified binaries, the built dashboard and a complete notice inventory are required. Linux/macOS receive `.tar.gz` with executable permissions; Windows receives ZIP, independently of the build host. `dist/packages/` contains archives, SHA256SUMS and a payload manifest. The smoke test extracts and runs the native target only; cross-compilation is not native execution evidence. Extracted packages install dependencies with `pnpm install --prod --frozen-lockfile --ignore-scripts`. See [package instructions](docs/PACKAGE_README.md). Checksums establish integrity; published beta.2 assets also have verified GitHub provenance attestations. Local packaging creates development archives. Use [GitHub Releases](https://github.com/DevChiniwala/atlas/releases) for published assets and their evidence.

## Test and explore

```sh
go test ./...
go vet ./...
pnpm test
pnpm --filter @atlas/web build
pnpm bench
```

After the web build, `./bin/atlas --repo /path/to/project open` serves the dashboard. Open the private URL it prints. Public pages use a labeled simulation; dashboard data comes from the local ledger. No source, transcript or telemetry upload is enabled by default.

For public static hosting, see the [deployment guide](docs/WEBSITE_DEPLOYMENT.md). Local builds discourage indexing; an explicit validated `ATLAS_PUBLIC_ORIGIN` enables public canonical URLs and the sitemap. The dashboard remains noindex. Publishing is a separate explicit operation.

The [public website](https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site) is accessible without signing in. Its dashboard uses labeled fixture data; run the Go engine locally for real project operations. Site version 6 links the published beta.3 packages. Deployment, hosted checks and earlier private-preview history are documented in the [deployment guide](docs/WEBSITE_DEPLOYMENT.md).

The local API exposes resource-scoped endpoints: `/api/v1/tasks`, `/api/v1/agents`, `/api/v1/changesets`, `/api/v1/decisions`, plus graph queries at `/api/v1/graph/*`.

Claude hooks are opt-in (`agents install claude` previews; add `--apply` to install). Codex uses an explicit `agents run codex "prompt"` wrapper and JSONL events, not pre-write enforcement. OpenCrawl provides optional read-only discovery/search; authenticated deployments remain unverified. See [adapters](docs/AGENT_ADAPTERS.md) and [OpenCrawl](docs/OPENCRAWL.md).

Current limits include two local branches, one merge base, bounded local project-reference analysis (no outFile bundles or ambiguous source mapping), unavailable external packages/types, advisory single-host leases, and incomplete power-loss/platform validation. Missing evidence returns `UNKNOWN` or `NOT_VERIFIED`. Hooks and local receipt hashes cannot stop a same-user process bypassing ATLAS with Git directly.

Original source is Apache-2.0. Dependencies retain their [notices](THIRD_PARTY_NOTICES.md). See [CONTRIBUTING.md](CONTRIBUTING.md).

## Architecture you can inspect

These schematic diagrams explain the implementation and its limits; they are not
live run data. Detailed shapes and authority rules are in the [protocol](docs/PROTOCOL.md),
[architecture](docs/ARCHITECTURE.md) and [local REST reference](docs/API_REFERENCE.md).

<details>
<summary>Integration workflow</summary>

This is the controlled workflow. Ordinary Git access and bypassable hooks do not enforce it; use protected refs where required.

```mermaid
flowchart LR
  A["Agent A commit"] --> P["Offline preflight"]
  B["Agent B commit"] --> P
  P --> V["Exact candidate and approved checks"]
  V --> R["Tree, policy and image-bound receipt"]
  R --> L["Explicit staging CAS"]
  P --> U["Conflict or UNKNOWN: investigate"]
  V --> F["FAIL or NOT_VERIFIED: block"]
  classDef core fill:#F7F5EF,stroke:#60731D,color:#0B0D0C;
classDef boundary fill:#0B0D0C,stroke:#C8FF2D,color:#F7F5EF;
  class A,B,P,V,R,L core;
  class U,F boundary;
```

</details>

<details>
<summary>Components and trust boundaries</summary>

The public website is a static fixture. Actual project APIs, state and verification run locally. OpenCrawl is optional untrusted context, never merge authority.

```mermaid
flowchart TD
  E["Opt-in agent metadata"] --> C["Go CLI"]
  C --> G["Native Git objects and refs"]
  C --> T["TypeScript Compiler API worker"]
  C --> D["Local SQLite ledger and graph"]
  C --> V["Approved bounded verifier"]
  C --> H["Local token-protected API"]
  H --> W["Local dashboard"]
  O["Optional untrusted OpenCrawl evidence"] -.-> C
  S["Public static website: fixture only"]
  classDef core fill:#F7F5EF,stroke:#60731D,color:#0B0D0C;
classDef boundary fill:#0B0D0C,stroke:#C8FF2D,color:#F7F5EF;
  class E,C,G,T,D,V,H,W core;
  class O,S boundary;
```

</details>

<details>
<summary>The Git-clean contract fixture</summary>

This describes the deterministic test, not live agent execution. Both branches pass separately; the combination is incompatible.

```mermaid
flowchart TD
  S["Shared AuthResponse.userId contract"] --> A["A renames field to subjectId; passes alone"]
  S --> B["B adds userId consumer; passes alone"]
  A --> M["Git-clean combined tree"]
  B --> M
  M --> T["Consumer expects removed userId"]
  T --> C["CONTRACT_BREAK with compiler location"]
  C --> F["Required combined typecheck fails"]
  classDef core fill:#F7F5EF,stroke:#60731D,color:#0B0D0C;
classDef boundary fill:#0B0D0C,stroke:#C8FF2D,color:#F7F5EF;
  class S,A,B,M,T core;
  class C,F boundary;
```

</details>

<details>
<summary>Versioned evidence lineage</summary>

This is conceptual lineage, not a sample API response or live graph. Typed SQLite projections retain actual commit/version provenance; context and decisions can become stale.

```mermaid
flowchart LR
  A["Agent and session"] --> T["Task and intent"]
  T --> C["Immutable change set"]
  C --> S["Versioned symbol or contract"]
  S --> D["Consumer dependency"]
  D --> V["Integration verification"]
  V --> R["Receipt covering exact inputs"]
  H["Historical decision"] -.-> S
  S --> X["Signature changed: potentially stale"]
  classDef core fill:#F7F5EF,stroke:#60731D,color:#0B0D0C;
classDef boundary fill:#0B0D0C,stroke:#C8FF2D,color:#F7F5EF;
  class A,T,C,S,D,V,R core;
  class H,X boundary;
```

</details>

<details>
<summary>Verification isolation</summary>

A container is defense in depth, not hostile multi-tenant isolation. A receipt hash is not an identity signature. Missing, cancelled or unsuccessful required checks cannot become PASS.

```mermaid
flowchart TD
  P["Explicit reviewed policy and local image ID"] --> I["Exact Git blobs in container tmpfs"]
  I --> C["Nonroot checks with network off"]
  C --> B["CPU, memory, process, time and output budgets"]
  B --> R["Bound receipt: PASS, FAIL or NOT_VERIFIED"]
  X["No host fallback, Docker socket or secret mounts"] -.-> C
  classDef core fill:#F7F5EF,stroke:#60731D,color:#0B0D0C;
classDef boundary fill:#0B0D0C,stroke:#C8FF2D,color:#F7F5EF;
  class P,I,C,B,R core;
  class X boundary;
```

</details>

For the complete source workflow, see [quickstart](docs/QUICKSTART.md). Task
completion, agent messages and board acknowledgments cannot replace verification.
Pairwise two-branch checks do not prove compatibility of an arbitrary N-way merge.
Authenticated provider and real OpenCrawl behavior remain separately unverified.

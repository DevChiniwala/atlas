<div align="center">

<a href="https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site">
  <img src="assets/readme/hero-banner.svg" alt="atlas — Parallel agents. One verified result." width="100%"/>
</a>

<br/><br/>

<a href="https://github.com/DevChiniwala/atlas/releases/tag/v0.1.0-beta.4"><img src="https://img.shields.io/badge/release-v0.1.0--beta.4-CBF833?style=flat&labelColor=0B0D0C" alt="Release v0.1.0-beta.4"/></a>
<a href="go.mod"><img src="https://img.shields.io/badge/go-1.27.5-F7F5EF?style=flat&labelColor=0B0D0C" alt="Go 1.27.5"/></a>
<a href="package.json"><img src="https://img.shields.io/badge/node-22.24.0-F7F5EF?style=flat&labelColor=0B0D0C" alt="Node 22.24.0"/></a>
<a href="package.json"><img src="https://img.shields.io/badge/typescript-6.0.3-F7F5EF?style=flat&labelColor=0B0D0C" alt="TypeScript 6.0.3"/></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-CBF833?style=flat&labelColor=0B0D0C" alt="Apache-2.0 License"/></a>
<a href="https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site"><img src="https://img.shields.io/badge/site-live%20fixture%20v8-F7F5EF?style=flat&labelColor=0B0D0C" alt="Live Fixture Site v8"/></a>

<p>
  <a href="#why-atlas">Why ATLAS</a> ·
  <a href="#how-atlas-works">How It Works</a> ·
  <a href="#quickstart">Quickstart</a> ·
  <a href="#architecture--trust-boundaries">Architecture</a> ·
  <a href="#temporal-graph-api--mcp">Graph, API &amp; MCP</a> ·
  <a href="#benchmarks">Benchmarks</a> ·
  <a href="#scope--security-limits">Limits</a>
</p>

</div>

---

> [!WARNING]
> **Avoid `atlas prune` on beta.4, including `--dry-run`.** That binary can
> delete old records immediately. [Preview-first retention](docs/PROTOCOL.md#local-retention)
> requires a build from the updated source.

> [!NOTE]
> **[ATLAS v0.1.0-beta.4](https://github.com/DevChiniwala/atlas/releases/tag/v0.1.0-beta.4) is published** (source `619f3e4`). All eight immutable release assets, SHA-256 checksums, GitHub build provenance attestations, CycloneDX 1.6 SBOM (238 components), and five native cross-platform archives have verified evidence. The [public website and fixture dashboard](https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site) (Site 8) passed [100 asset checks](docs/evidence/site8-integrity.json) and [hosted browser tests](docs/evidence/site8-hosted.json). It still links beta.4. Earlier `v0.1.0-beta.1` packages retain their disclosed [dependency advisory](docs/SECURITY_UPDATE_2026-12-05.md). See [implementation status and limits](docs/IMPLEMENTATION_STATUS.md) and the [quality plan](docs/QUALITY_PLAN.md).

**Parallel agents. One verified result.**

ATLAS is a local-first integration control plane for parallel coding agents. It detects cross-branch TypeScript contract incompatibilities over immutable Git snapshots, maintains a versioned SQLite temporal dependency graph, verifies combined candidates inside an isolated Linux container policy, and gates explicit staging-ref landing (`refs/heads/atlas/*`) behind matching verified receipts.

---

<h2 id="why-atlas">Why ATLAS — The Git-Clean Contract Break</h2>

Two parallel agent branches can each typecheck cleanly in isolation and merge cleanly in Git without textual conflicts — yet break production because one branch altered an exported contract while the other added a consumer expecting the old signature.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme/problem-contract-break-dark.svg"/>
    <source media="(prefers-color-scheme: light)" srcset="assets/readme/problem-contract-break-light.svg"/>
    <img src="assets/readme/problem-contract-break-dark.svg" alt="Git-clean contract break illustration: AuthResponse.userId renamed vs consumer expectation" width="100%"/>
  </picture>
</p>

In the bundled deterministic fixture (`pnpm demo`), one branch renames `AuthResponse.userId` to `subjectId` while the second branch adds a consumer reading `response.userId`. Git merges the candidate tree cleanly (`git merge-tree --write-tree`), whereas `atlas preflight` reports `CONTRACT_BREAK` with exact TypeScript compiler diagnostics (`exit 1`). A compatible control branch pair reports `NO_DETECTED_CONFLICT` (`exit 0`). Without an approved container verifier image, execution gates remain `NOT_VERIFIED` (`exit 3`).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme/divider-dark.svg"/>
    <source media="(prefers-color-scheme: light)" srcset="assets/readme/divider-light.svg"/>
    <img src="assets/readme/divider-dark.svg" alt="" width="100%"/>
  </picture>
</p>

<h2 id="how-atlas-works">How ATLAS Works</h2>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme/pipeline-4stage-dark.svg"/>
    <source media="(prefers-color-scheme: light)" srcset="assets/readme/pipeline-4stage-light.svg"/>
    <img src="assets/readme/pipeline-4stage-dark.svg" alt="ATLAS four-stage pipeline: Detect, Coordinate, Verify, Land and CLI exit codes" width="100%"/>
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme/divider-dark.svg"/>
    <source media="(prefers-color-scheme: light)" srcset="assets/readme/divider-light.svg"/>
    <img src="assets/readme/divider-dark.svg" alt="" width="100%"/>
  </picture>
</p>

<h2 id="quickstart">Quickstart</h2>

<p align="center">
  <img src="assets/readme/terminal-quickstart.svg" alt="ATLAS CLI workflow from build and policy approval through preflight, container verify, and CAS staging land" width="100%"/>
</p>

### Prerequisites & Local Source Build

Requires Git with `merge-tree --write-tree`, **Go `1.27.5`**, **Node `22.24.0`**, and **pnpm `10.33.2`**. Install dependencies once; core preflight, ledger, and fixtures run offline without model providers or API keys. Extracted [release archives](https://github.com/DevChiniwala/atlas/releases) do not require Go.

```sh
git clone https://github.com/DevChiniwala/atlas.git
cd atlas
pnpm install --frozen-lockfile --ignore-scripts
go build -o bin/atlas ./cmd/atlas
./bin/atlas doctor
pnpm demo
```

> [!TIP]
> On Windows, build `bin/atlas.exe` (`go build -o bin/atlas.exe ./cmd/atlas`) and invoke `.\bin\atlas.exe`. Keep the binary inside `bin/` because it locates the trusted TypeScript analyzer (`analyzers/typescript/`) and adapters (`adapters/`) relative to that executable path.

For a shorter first run from source, use `pnpm demo --text` or
`./bin/atlas demo --text`. The report identifies the changed field and
the caller, then explains why each candidate did or did not pass.
[See a recorded no-image run](docs/evidence/demo-short.txt).
Use `pnpm demo` for the full JSON.

In a source build, `./bin/atlas doctor --text` summarizes local tools.
With two committed branches, add `--text` to `preflight` to see the changed
contract, consumer and next step. `verify` and `receipt show` also support
this view. JSON remains the default. These flags are absent from beta.4.

The terminal plate above is an illustration, not captured output. Configure a
valid local image and required checks before approving a policy. The conflict
branches remain blocked; a distinct compatible control can pass verification.

### Verify an Exact Candidate in an Isolated Container

Docker is optional for static `preflight` and required for `verify`. Keep `.atlas/config.json` a regular file in a regular `.atlas` directory — policy reads use root-relative handles (`os.OpenRoot`), reject symlinks/reparse points/junctions, enforce a `64 KiB` size cap, and refuse metadata changes during read.

`atlas init` creates an incomplete, unapproved policy in `.atlas/config.json`.
In a source build, run `atlas config explain --text` inside the project to see
what is missing. The command shows one next step and never starts checks.
An unfinished policy returns exit 2. A blocked prerequisite returns exit 3.

Review the pinned local image and each argument. Run `atlas config validate`
and retain the `policy_hash` for the policy you reviewed. Once you trust it,
use `atlas config approve --expect REVIEWED_HASH --accept-execution`, replacing
`REVIEWED_HASH` with that full digest. A changed policy stops the approval.
[Setup guide](docs/PROTOCOL.md#diagnose-and-approve-a-policy) ·
[Example outcomes](docs/evidence/policy-setup.json). The diagnostic and
`--expect` on policy approval are new in source and absent from beta.4.

**Linux / macOS:**

```sh
docker build -f scripts/verifier.Dockerfile -t atlas-verifier:dev .
ATLAS_TEST_IMAGE=$(docker image inspect atlas-verifier:dev --format '{{.Id}}') \
  ATLAS_EVIDENCE_FILE=docs/evidence/offline-demo.json pnpm demo
```

**Windows PowerShell:**

```powershell
docker build -f scripts/verifier.Dockerfile -t atlas-verifier:dev .
$env:ATLAS_TEST_IMAGE = docker image inspect atlas-verifier:dev --format '{{.Id}}'
$env:ATLAS_EVIDENCE_FILE = 'docs/evidence/offline-demo.json'
pnpm demo
```

To analyze and verify your own repository (never modifies your active checkout; lands only to `refs/heads/atlas/*`):

```sh
./bin/atlas --repo /path/to/project init
./bin/atlas --repo /path/to/project preflight agent/a agent/b
```

### Extended Analyzer Fixture Modes

| Demo Command | Exercised Scope |
|---|---|
| `pnpm demo` | Default ATLAS strict/ES2022/NodeNext baseline (`auth.ts` + `consumer.ts`) |
| `node scripts/demo.mjs --project-config` | Root `tsconfig.json` inheritance, `exclude`, `@app/*` aliases & scope-drop `UNKNOWN` |
| `node scripts/demo.mjs --project-references` | Transitive project references, in-memory `tsc --build` & `via` declaration lineage |
| `node scripts/demo.mjs --snapshot-packages` | Tracked Git-snapshot `node_modules` config/type packages & content fingerprints |
| `node scripts/demo.mjs --imported-packages` | Explicit `atlas deps import` bundle capture (deletes host `node_modules/` before verify) |

<details>
<summary><strong>Full CLI command reference</strong> (verified against <code>cmd/atlas/*.go</code>)</summary>

| Command | Purpose | Notes / Exit Behavior |
|---|---|---|
| `atlas version` / `atlas help` | Print build version or CLI summary | Always exit `0` |
| `atlas doctor` | Probe `git`, `node`, `docker`, `claude`, `codex`, TS worker & OpenCrawl | Exit `4` if `git` missing |
| `atlas demo` | Run `scripts/demo.mjs` | Exit `0` or `4` |
| `atlas init` | Create unapproved `.atlas/config.json` & SQLite ledger | Rejects symlinked policy paths |
| `atlas status` | List worktrees and dirty state | Uncommitted edits are never analyzed |
| `atlas preflight A B [--context-task ID]` | Candidate merge-tree + TypeScript AST conflict check | `0` clean, `1` break/text, `3` `UNKNOWN` |
| `atlas config explain --text` (source) | Inspect policy, approval, engine and image | No execution or permission changes |
| `atlas config validate` / `approve --accept-execution` | Validate or approve the parsed policy | Source also accepts `--expect REVIEWED_HASH` on approval |
| `atlas verify A B [--target REF]` | Run approved tmpfs Docker policy & persist receipt + graph | `0` `PASS`, `1` `FAIL`, `3` `NOT_VERIFIED` |
| `atlas receipt show ID` | Display stored verification receipt JSON | Exit `2` if missing or invalid ID |
| `atlas land --receipt ID --target REF` | Re-derive preconditions & CAS-update `refs/heads/atlas/*` | Refuses non-`PASS` or moved refs (`1`) |
| `atlas recover [--apply]` | Inspect pre-CAS landing journal & remove expired containers/scratch | Never mutates Git refs |
| `atlas deps import PLAN.json [--apply --expect SHA256]` | Deterministic preview/import of selected `.d.ts`/JSON/licenses | Stages under `vendor/atlas-deps/*` |
| `atlas task create` / `update` | Manage advisory local tasks (`open`/`in_progress`/`completed`/`failed`) | Atomic transitions + events |
| `atlas intent publish` / `conflicts` | Publish scope intent or check advisory `POTENTIAL_SEMANTIC_CONFLICT` | Exit `1` if overlapping risks found |
| `atlas claim acquire` / `renew` / `release` | Advisory epoch-fenced lease management (`1..3600`s TTL) | Clock rollback fences active claims |
| `atlas graph` / `affected` / `stale` / `coverage` / `inspect` | Query temporal contract impact graph & branch projections | `affected`/`stale` exit `1` on matches |
| `atlas prune` (unreleased source only) | Preview old events and all unreferenced facts | See [retention](docs/PROTOCOL.md#local-retention) before applying. Beta.4 deletes immediately. |
| `atlas agents list` / `install claude` / `run codex` | Inspect adapters, toggle Claude hooks (`--apply`), or run Codex NDJSON | Advisory observation only |
| `atlas connect opencrawl` / `context ...` / `board ...` | Explicit consent-hashed OpenCrawl search & board reconciliation | Untrusted evidence only |
| `atlas open` / `mcp` | Launch loopback dashboard (`127.0.0.1:7431`) or stdio MCP server | `mcp` exposes 3 tools (`server.mjs`) |

</details>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme/divider-dark.svg"/>
    <source media="(prefers-color-scheme: light)" srcset="assets/readme/divider-light.svg"/>
    <img src="assets/readme/divider-dark.svg" alt="" width="100%"/>
  </picture>
</p>

<h2 id="architecture--trust-boundaries">Architecture &amp; Trust Boundaries</h2>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme/architecture-boundaries-dark.svg"/>
    <source media="(prefers-color-scheme: light)" srcset="assets/readme/architecture-boundaries-light.svg"/>
    <img src="assets/readme/architecture-boundaries-dark.svg" alt="ATLAS system architecture and trust boundaries across adapters, Go engine, TS worker, SQLite ledger, and tmpfs Docker sandbox" width="100%"/>
  </picture>
</p>

### TypeScript Snapshot Analyzer (`atlas-ts/5`, TypeScript `6.0.3`)

- **Closed Virtual Filesystem (`analyzers/typescript/`)**: Reads only immutable Git snapshot blobs mapped under `/atlas` (`caseSensitive: true`), plus bundled TypeScript `lib.*.d.ts` files. Never executes project JavaScript, compiler plugins, package installs, or build scripts.
- **Supported Config & References**: Resolves root `tsconfig.json`, local `extends`, `files`/`include`/`exclude`, local `paths` aliases, and transitive `projectReferences` compiled freshly in memory (ignoring tracked `.tsbuildinfo`/pre-built `.d.ts`). Records config/program/declaration SHA-256 provenance and `via` unique-declaration-name mappings.
- **Snapshot Dependency Context & Explicit Import**: Resolves `git-snapshot` packages (up to `32` packages, `4096` TS/JSON files, `8 MiB` total, `64 KiB` manifests). Use `atlas deps import PLAN.json [--apply --expect SHA256]` ([guide](docs/DEPENDENCY_IMPORT.md)) to capture selected local declarations/configs/licenses cleanly into Git before analysis.
- **Fail-Closed `UNKNOWN` Behavior**: Missing/cyclic configs, `noCheck`/`noResolve`, compiler plugins, JS inputs, bundled `outFile`, ambiguous generated-declaration mappings, inconsistent package copies, and dropped previously analyzed files return `UNKNOWN` (`exit 3`) rather than a false clean pass. See [supported TypeScript scope](docs/TYPESCRIPT_ANALYZER.md).

### Isolated Container Verification (`atlas-linux-tmpfs-v1`)

- **No Host Bind Mounts or Fallback**: Git blobs (`100644`/`100755` only; symlinks/submodules rejected) stream via tar into a `256 MiB` `/work` tmpfs inside one local Linux container (`--network=none`, `--read-only`, `--user=65534:65534`, `--cap-drop=ALL`, `--security-opt=no-new-privileges`, `512m` memory/swap, `1` CPU, `64` PIDs).
- **Hardened In-Container Runner (`cmd/atlas-runner`)**: Drops dumpability (`prctl(PR_SET_DUMPABLE, 0)`), validates `/proc` contains only PID 1 + runner (`quiet()`), verifies every tracked file's Git blob hash & mode before and after each check, redacts credential patterns from bounded `64 KiB` logs, and binds the resulting receipt to `input_shas`, `candidate_tree_oid`, `input_manifest_hash`, `policy_hash`, and `executor_image_digest`.
- **Compare-and-Swap Staging & Recovery**: `atlas land --receipt ID --target refs/heads/atlas/staging` re-derives all preconditions and executes an atomic `git update-ref --stdin` transaction after verifying staging is an ancestor of both inputs. `atlas recover [--apply]` audits unresolved `integration.landing` events and removes expired managed containers and scratch directories without touching Git refs.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme/divider-dark.svg"/>
    <source media="(prefers-color-scheme: light)" srcset="assets/readme/divider-light.svg"/>
    <img src="assets/readme/divider-dark.svg" alt="" width="100%"/>
  </picture>
</p>

<h2 id="temporal-graph-api--mcp">Temporal Graph, Coordination, Local API &amp; MCP</h2>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme/temporal-graph-lineage-dark.svg"/>
    <source media="(prefers-color-scheme: light)" srcset="assets/readme/temporal-graph-lineage-light.svg"/>
    <img src="assets/readme/temporal-graph-lineage-dark.svg" alt="ATLAS SQLite WAL schema v4 lineage across sessions, changesets, symbols, edges, and decisions" width="100%"/>
  </picture>
</p>

### Temporal Graph & Advisory Coordination

```sh
./bin/atlas --repo /path/to/project graph                                 # full graph view
./bin/atlas --repo /path/to/project graph affected src/auth.ts AuthService # dependent active sessions
./bin/atlas --repo /path/to/project graph stale                           # decisions referencing changed signatures
./bin/atlas --repo /path/to/project graph coverage src/auth.ts AuthService # PASS receipts covering symbol
./bin/atlas --repo /path/to/project inspect --branch agent/a              # branch-scoped graph view
```

Verification writes receipt, event, and graph projection inside a single SQLite WAL transaction (`ReceiptWith`). Projection errors roll back the receipt transaction so CLI, API, and MCP views stay consistent. Coordination claims (`claim acquire|renew|release`) are single-host advisory epoch-fenced leases; `intent conflicts` scans up to `500` active intents (`1,000` risk cap) for advisory `POTENTIAL_SEMANTIC_CONFLICT` warnings.

### Local REST API, Dashboard, MCP & Optional Integrations

[Use the local dashboard](docs/LOCAL_DASHBOARD.md) to inspect two branches, find receipts and review the checks behind each verdict.

Build the static Next.js dashboard once (`pnpm --filter @atlas/web build`), then launch `./bin/atlas --repo /path/to/project open`. The loopback server binds `127.0.0.1:7431` (or `ATLAS_DASHBOARD_PORT`), prints a private Bearer token in the URL fragment, enforces Host/Origin matching and `120 req/min` rate limiting, and serves local ledger projections — while hosted pages on the [public website](https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site) run solely in labeled deterministic fixture mode.

| Surface | Details & Safety Controls | Reference |
|---|---|---|
| **Loopback REST API (17 routes)** | `GET /api/v1/{health,state,tasks,agents,changesets,decisions,branches,policy,receipts/:id,jobs/:id}`, `GET /api/v1/graph`, `GET /api/v1/graph/{affected,stale,coverage}`, `POST /api/v1/{preflight,verify,jobs/:id/cancel}` | [API Reference](docs/API_REFERENCE.md) |
| **Stdio MCP Server** | `atlas mcp` exposes `atlas_status` (read-only), `atlas_preflight` (read-only, 60s), and `atlas_verify` (requires approved policy, 10m); rejects shell/argument injection | [`adapters/mcp/server.mjs`](adapters/mcp/server.mjs) |
| **Agent Adapters** | Opt-in Claude Code hooks (`agents install claude [--apply]`) and explicit Codex wrapper (`agents run codex "prompt"`); advisory session projection only | [Agent Adapters](docs/AGENT_ADAPTERS.md) |
| **OpenCrawl Context** | `context preview` → `context fetch --accept-context-sharing --expect HASH`; bounded to 5 redacted snippets (`trust_level: untrusted`), optional offline `--context-task` attach | [OpenCrawl Guide](docs/OPENCRAWL.md) |
| **Board Reconciliation** | `board preview|prepare` → `board publish --expect HASH --accept-workspace-visibility` → `board reconcile` (`MATCH_OBSERVED` / `AMBIGUOUS` / `UNAVAILABLE`); zero automatic retries | [Board Guide](docs/BOARD_NOTIFICATIONS.md) |

Test the offline mock flows without credentials using `node scripts/mcp-smoke.mjs`, `node scripts/context-smoke.mjs`, and `node scripts/board-smoke.mjs`.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme/divider-dark.svg"/>
    <source media="(prefers-color-scheme: light)" srcset="assets/readme/divider-light.svg"/>
    <img src="assets/readme/divider-dark.svg" alt="" width="100%"/>
  </picture>
</p>

<h2 id="benchmarks">Benchmark v2 Results &amp; Methodology</h2>

Benchmark v2 generates **24 deterministic SHA-1 Git repositories** (10 cross-file contract breaks, 11 compatible controls, 1 textual conflict, 1 invalid broken branch, 1 `noCheck` unsupported config) and compares real `git merge-tree`, NUL-delimited `git diff` path overlap, `atlas preflight`, and container-executed `atlas verify` receipts.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme/benchmarks-v2-dark.svg"/>
    <source media="(prefers-color-scheme: light)" srcset="assets/readme/benchmarks-v2-light.svg"/>
    <img src="assets/readme/benchmarks-v2-dark.svg" alt="Benchmark v2 results across 24 synthetic Git fixtures comparing git_only, file_overlap, atlas_static, and atlas_verified" width="100%"/>
  </picture>
</p>

```sh
pnpm bench
ATLAS_BENCH_TEST_IMAGE=$(docker image inspect atlas-verifier:dev --format '{{.Id}}') \
  node benchmarks/run.mjs --output docs/evidence/benchmark-verified.json
```

See [benchmark methodology and limits](docs/BENCHMARKS.md) and the [release acceptance audit](docs/RELEASE_AUDIT.md). Descriptive latencies include CLI process startup on the recorded environment; real-agent productivity, cost per accepted change, and OpenCrawl context uplift remain explicitly `NOT_MEASURED`.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme/divider-dark.svg"/>
    <source media="(prefers-color-scheme: light)" srcset="assets/readme/divider-light.svg"/>
    <img src="assets/readme/divider-dark.svg" alt="" width="100%"/>
  </picture>
</p>

## Cross-Platform Build, Packaging &amp; Tests

```sh
# Run offline unit suites, vet, web build & synthetic benchmarks
go test ./...
go vet ./...
pnpm test
pnpm --filter @atlas/web build
pnpm bench

# Cross-compile static Go binaries (linux/amd64, linux/arm64, darwin/amd64, darwin/arm64, windows/amd64)
node scripts/build.mjs
node scripts/licenses.mjs
node scripts/package.mjs
node scripts/package-smoke.mjs
```

Binaries and `manifest.json` are written under `dist/`; distributable `.tar.gz`/`.zip` bundles, `SHA256SUMS`, and `manifest.json` go to `dist/packages/` (see [package instructions](docs/PACKAGE_README.md) and [website deployment](docs/WEBSITE_DEPLOYMENT.md)). To repeat anonymous checks against the [public website](https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site), run `node scripts/hosted-smoke.mjs --require-headers --site-version=8` and `node scripts/hosted-integrity-smoke.mjs`.

<h2 id="scope--security-limits">Scope &amp; Security Limits</h2>

- **Early beta status**: No independent security or WCAG accessibility certification is claimed; core logic is offline-tested, while authenticated live Claude/Codex provider calls and real OpenCrawl workspaces remain separately unverified.
- **Two-branch scope**: Supports exactly two distinct local branches and one merge base; pairwise checks do not prove compatibility of an arbitrary N-way merge. `NO_DETECTED_CONFLICT` is not a general semantic-correctness guarantee.
- **Same-user & host boundaries**: Hooks, SQLite WAL leases, and local receipt SHA-256 digests are integrity/coordination aids, not cryptographic signatures or OS privilege isolation; a same-user process with direct Git access can bypass ATLAS unless repository branch protection is enforced.
- **Analyzer & runtime boundaries**: No arbitrary JS/plugin execution, no nested monorepo auto-discovery outside root `tsconfig.json`, single-host SQLite coordination only, ephemeral in-memory API verification jobs (1 concurrent), and incomplete power-loss crash testing.

Original source is licensed under [Apache-2.0](LICENSE); third-party dependencies retain their [notices](THIRD_PARTY_NOTICES.md). See [CONTRIBUTING.md](CONTRIBUTING.md), [ARCHITECTURE.md](docs/ARCHITECTURE.md), [PROTOCOL.md](docs/PROTOCOL.md), [STATE_MACHINE.md](docs/STATE_MACHINE.md), and [SECURITY.md](docs/SECURITY.md).

<br/>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme/footer-banner-dark.svg"/>
    <source media="(prefers-color-scheme: light)" srcset="assets/readme/footer-banner-light.svg"/>
    <img src="assets/readme/footer-banner-dark.svg" alt="atlas — Parallel agents. One verified result." width="100%"/>
  </picture>
</p>

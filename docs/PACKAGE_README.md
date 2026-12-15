# ATLAS development package

Parallel agents. One verified result.

This package contains the ATLAS executable, the TypeScript/MCP runtime sources,
a static website/dashboard, policy documentation and third-party notices.
Local packaging does not publish a release. Published beta assets and their
build attestations are available only after the release gate passes. The core
does not require a hosted service.

## Prerequisites and setup

Use Git with merge-tree --write-tree, Node 22.24.0 and pnpm 10.33.2.
Go is not needed to run this extracted package. Docker is optional for static
analysis and required for approved verification. Never run repository tests on
the host as a fallback.

Verify the archive against the accompanying SHA256SUMS before extracting.
Checksums detect changed bytes; they do not establish a publisher identity.
Linux/macOS archives are tar.gz with executable permissions preserved; Windows
archives are ZIP. Extract to a private directory, then run:

    pnpm install --prod --frozen-lockfile --ignore-scripts
    ./bin/atlas doctor
    pnpm demo --text

Use `pnpm demo` without the flag for the full JSON report.

On Windows use .\bin\atlas.exe instead of ./bin/atlas. The first dependency
installation requires network access unless the pinned packages are cached.
After installation, static preflight and the fixture work without model keys
or network. Keep bin, analyzers, adapters, scripts, pkg and web/out together.

For a project:

    ./bin/atlas --repo /path/to/project init
    ./bin/atlas --repo /path/to/project preflight agent/a agent/b
    ./bin/atlas --repo /path/to/project open

The last command prints a private local dashboard URL. Do not share its token.
The public pages contain labeled simulated data; authenticated dashboard views
read the local repository ledger. No telemetry or history upload is enabled.

For a setup check, run `./bin/atlas --repo /path/to/project config explain --text`.
It shows missing prerequisites without executing checks. A valid setup still
needs verification on the actual candidate. Use the policy hash from
`config validate` to pin your review with `--expect REVIEWED_HASH` on explicit
approval. The command is new since beta.4. See docs/PROTOCOL.md.

Verification requires an immutable local Docker image and a separately approved
.atlas/config.json policy. Read docs/PROTOCOL.md before approving execution.
The bundled scripts/verifier.Dockerfile builds the demonstration image using the
included cmd/atlas-runner and internal/sandbox Go sources. Git bytes/modes stream
into a Linux tmpfs instead of a host bind mount. Rebuild and approve the new
image/policy after upgrading; legacy receipts need fresh execution to land. Missing
checks produce NOT_VERIFIED. Landing remains a separate explicit staging-ref CLI
action; a clean textual merge or a historical PASS never authorizes new inputs.

Adapters are opt-in. Read docs/AGENT_ADAPTERS.md and docs/OPENCRAWL.md. No live
provider/OpenCrawl connection is claimed by this package.

To remove this extracted installation, remove its directory after stopping its
local server. Repository-local ledgers and any explicitly installed hooks are
separate: uninstall hooks with the CLI first. Do not delete a project's Git
common directory. This package changes no global agent configuration.

The optional `deps import` command is documented in docs/DEPENDENCY_IMPORT.md;
it previews local type/config selections, preserves notices, requires an exact
preview hash to apply, and never installs packages. Review and commit its output
before analysis/verification.

Optional task context uses explicit preview/fetch consent; test
the complete CLI workflow offline with `node scripts/context-smoke.mjs`. It starts
only a loopback mock and never calls real OpenCrawl or board services. See
docs/OPENCRAWL.md for caching, deletion and unverified live compatibility.

Board notifications require offline review, discovery preparation
and explicit exact-hash/workspace consent. `node scripts/board-smoke.mjs` exercises
this with a loopback mock, not a real workspace. See docs/BOARD_NOTIFICATIONS.md.

The same script tests 16 checks including read-only reconciliation. `board
reconcile ID` previews an exact bounded query; --expect and --accept-read permit
that read only. `board observations ID` stays offline. Matches never promote an
uncertain dispatch or authorize a retry, deletion or integration.

Benchmarks ship in benchmarks/. After dependency installation, run
`node benchmarks/run.mjs --cases rename-field,independent-features,textual-conflict,individual-branch-error,unsupported-configuration`
for five generated offline controls. Default full corpus is 24. Actual container
verification needs explicit ATLAS_BENCH_TEST_IMAGE; see docs/BENCHMARKS.md. A static
compiler oracle never authorizes integration or substitutes for missing checks.

Original source: Apache-2.0. Required dependency licenses and notices are retained
in THIRD_PARTY_NOTICES.md and docs/licenses. Source and publication status:
https://github.com/DevChiniwala/atlas. Until publication, access is restricted.

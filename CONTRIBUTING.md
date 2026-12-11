# Contributing to ATLAS

Use generated repositories for development fixtures and keep your actual working
tree intact. The offline core needs no provider account or model credits.

## Prerequisites and setup

Use Git with merge-tree --write-tree, Go1.27.5, Node22.24.0 and pnpm10.33.2.
Docker with a Linux engine is optional for static analysis and required for
container verification. Building the verifier image downloads pinned public bases.

Clone https://github.com/DevChiniwala/atlas, then run:

~~~sh
pnpm install --frozen-lockfile --ignore-scripts
go build -o bin/atlas ./cmd/atlas
./bin/atlas doctor
pnpm demo
~~~

On Windows use bin/atlas.exe and .\bin\atlas.exe. Keep the executable in bin/:
the analyzer, adapters and dashboard resolve relative to this complete layout.
For end-user installation use the complete [runtime packages](docs/PACKAGE_README.md);
copying only a Go executable does not install ATLAS's runtime assets.

## Validation

~~~sh
go test -race ./...
go vet ./...
pnpm test
pnpm --filter @atlas/web build
pnpm format:web:check
~~~

node scripts/check.mjs records its exact commands and output. ATLAS_GO can select
that script's Go executable. The Makefile separately accepts GO=/path/to/go.
make lint runs Go vet and the existing web formatter; make fmt changes source
formatting and should be followed by reviewing the diff. Optional third-party
linter configurations must not be described as passing without pinned tools and
actual execution.

For approved container tests, build scripts/verifier.Dockerfile and use its local
immutable image ID through ATLAS_TEST_IMAGE. Follow [the tested README flow](README.md)
for platform-specific commands. Never replace required execution with a host
fallback or static/mock evidence. Record missing-image skips explicitly.
Changes to verification or landing need both successful and denied real-container
cases. They must preserve exact-tree/policy/image bindings and staging CAS.

After building the dashboard, run node scripts/web-smoke.mjs and
node scripts/a11y-smoke.mjs with an approved fixture through ATLAS_DEMO_EVIDENCE.
The Linux CI job supplies fresh approved-image fixtures and separately runs the
browser matrix. A static build alone is not browser or container evidence.

## Project structure and changes

- cmd/atlas and internal/: Go CLI, Git/state/coordination/verification/API.
- analyzers/typescript/: version-pinned Compiler API and dependency evidence.
- adapters/: explicit provider processes, ATLAS MCP and optional OpenCrawl.
- web/: static-export website and local dashboard.
- scripts, benchmarks and docs/: reproducible checks, synthetic fixtures and evidence.

Read [architecture](docs/ARCHITECTURE.md), [protocol](docs/PROTOCOL.md),
[implementation status](docs/IMPLEMENTATION_STATUS.md) and HANDOFF.md first.
Use a focused branch from current master and a separate worktree for concurrent
agents: codex/* for Codex, claude/* for Claude, feature/* for manual work.
Keep file ownership separate and integrate through reviewed, current-head tests.

Format Go with gofmt, run Go vet and preserve meaningful errors. Use ES modules,
strict TypeScript and the checked-in web formatting policy. Comments should
explain constraints when the code cannot make them clear. Test observable success,
denial and recovery behavior; tests must fail when that behavior regresses.

Open a PR with the concrete problem/result, exact commands, failures/skips and
reproduction evidence. Passing CI is not independent human review. Master uses
normal protected PR merges; do not push directly, force, bypass protection or
reuse earlier-source results as proof for a changed head. The owner review count
may be zero; do not claim that implies independent approval.

## Privacy, dependencies and support

Provider calls, capture/uploads, telemetry, pushes and global configuration changes
must never be implicit side effects. Keep credentials, private source, transcripts
and sensitive logs out of source, issues and public evidence. Do not run destructive
fixtures in a contributor checkout or label untested features complete.

Preserve THIRD_PARTY_NOTICES.md and upstream license texts. After dependency
changes run node scripts/licenses.mjs and review the frozen lockfile, audit and
retained notices. Major Compiler API/runtime upgrades require compatibility work,
not just a successful package installation. Update the changelog, protocol and
implementation status for actual behavior changes. Do not edit AGENTS.md or the
master contract without an explicit need and discussion.

Use [issues](https://github.com/DevChiniwala/atlas/issues) for sanitized reproducible
bugs and feature requests. Include version, tool versions, expected/actual behavior
and minimal reproduction/report IDs. Keep failures and missing evidence visible.
Report suspected vulnerabilities through [private reporting](https://github.com/DevChiniwala/atlas/security/advisories/new),
not a public issue. See [the security policy](SECURITY.md). No dummy report or
private inbox content is required.

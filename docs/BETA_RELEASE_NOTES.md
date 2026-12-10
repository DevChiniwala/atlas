# ATLAS v0.1.0-beta.3

Parallel agents. One verified result.

This beta provides offline Git/TypeScript preflight, isolated combined-candidate
verification, immutable receipts and explicit compare-and-swap landing to staging.
The dashboard runs locally; the public demo uses clearly labeled fixture data.

This update bounds Codex stream handling when cancellation, malformed output or
parent exit leaves inherited stdout/stderr open. Such failures close the observed
session as failed; a turn.completed event alone does not establish process success.
It also fixes packaged `version` and `--version` output to report the linked build
version, and checks both spellings in the extracted native archive outside Git.
Local fake-process regressions reproduce the original failures without provider
calls. Bounded stream handling does not guarantee termination of detached provider
descendants, remote request cancellation or a refund of provider quota.

Builds pin Go 1.27.5, which includes the December 8 standard-library security
fixes described in the [Go release notes](https://go.dev/doc/devel/release#go1.27.5).
The supported Node runtime is pinned to22.24.0 after its
[security release](https://nodejs.org/en/blog/release/v22.24.0). Node is installed
separately by the user; the verifier base also pins its new immutable image.
The patched Node dependency pins from beta.2 remain in place. Existing beta.1 and
beta.2 tags, archives and provenance are immutable; extract upgrades separately.

Native-release verification requires an explicit tag/source pair. The repository
also includes privacy-aware bug/feature forms and a PR template, reusing the
existing Claude project work with attribution in docs/DECISIONS.md.

## Install

Download the archive for your platform from this release, verify its SHA256SUMS
entry, and extract it to a directory you own. Use Git with merge-tree --write-tree,
Node 22.24.0 and pnpm 10.33.2. In that directory run:

```sh
pnpm install --prod --frozen-lockfile --ignore-scripts
./bin/atlas version
./bin/atlas doctor
pnpm demo
```

Windows: use `.\bin\atlas.exe`. The initial dependency install needs network
access unless cached. Afterwards static preflight needs no network or model key.
These are multi-component runtime packages, not standalone Go-only executables.

Use `gh attestation verify <archive> --repo DevChiniwala/atlas` to verify build
provenance. Checksums and attestations do not prove security or integrated
correctness of your project. The SBOM covers installed Go/JS runtime and build/test
dependencies on the build host; it is not an OS or verifier-image inventory.

## Verification and limitations

Docker and a separately approved immutable-image policy are required for executed
checks. Missing checks remain NOT_VERIFIED. A clean Git merge or static report
never authorizes landing. Changed branches, policy or staging target require new
verification. Containers are defense in depth, not hostile multi-tenant isolation.

Source CI executes native package checks on Linux, macOS and Windows. The publish
job cross-compiles all five release archives on Linux and smoke-tests the Linux
archive. Source CI and cross-compilation do not establish native execution of every
published archive. Post-publication results must bind this beta.3 source, archive
hashes and tagged checker; earlier beta.2 native results are historical. Consult
the release's actual workflow/artifact results and docs/IMPLEMENTATION_STATUS.md.
Targets without matching published-archive execution remain experimental.

Claude/Codex event adapters and OpenCrawl workflows have offline/mock coverage.
Authenticated model runs and real OpenCrawl workspace behavior remain unverified.
They are opt-in; no telemetry or transcript capture is enabled by default.
TypeScript analysis has documented unsupported configurations that return UNKNOWN.
Benchmark results describe deterministic synthetic fixtures, not agent productivity.

## Upgrade, removal and reporting

Extract upgrades separately and review policy/image changes before approval.
Stop the local server before removing its installation. Uninstall explicitly added
hooks first; preserve project ledgers and Git common directories. Report defects
through repository issues and security vulnerabilities through the private
reporting route described in SECURITY.md. Never post credentials in public issues.

# ATLAS v0.1.0-beta.2

Parallel agents. One verified result.

This beta provides offline Git/TypeScript preflight, isolated combined-candidate
verification, immutable receipts and explicit compare-and-swap landing to staging.
The dashboard runs locally; the public demo uses clearly labeled fixture data.

This security update pins cross-spawn7.1.2 (GHSA-w3gc-668g-rf8f) and the affected
minimatch11.x range to11.0.10 (GHSA-3924-r96c-gp9w), retaining their notices. The
original beta.1 archives remain unchanged with their original affected lockfile
and an appended public security note. Extract this version separately; do not
overwrite a running installation or silently change approved project policies.

## Install

Download the archive for your platform from this release, verify its SHA256SUMS
entry, and extract it to a directory you own. Use Git with merge-tree --write-tree,
Node 22.23.5 and pnpm 10.33.2. In that directory run:

```sh
pnpm install --prod --frozen-lockfile --ignore-scripts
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

CI exercises package workflows natively on Linux, macOS and Windows. The publish
job cross-compiles all five release archives on Linux and smoke-tests the Linux
archive. See each job's source, architecture and package hashes for exact coverage;
native source-job checks do not imply every published archive ran on its target.
Post-publication native package results must identify this exact beta.2 source
and archive hashes. The five-target beta.1 results are historical functional
proof, not beta.2 execution or security evidence. Cross-built targets remain
experimental until matching native results are recorded.

Post-publication update: [run 47471038060](https://github.com/DevChiniwala/atlas/actions/runs/47471038060)
passes all five actual published targets,15 checks each. Downloaded result
artifact digests, source/script identities and timing were checked. These are
static CLI/mock MCP package checks, separate from Linux source CI's Docker tests
and from authenticated providers. Source89dda699 and all eight assets remain unchanged.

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

# ATLAS v0.1.0-beta.1

Parallel agents. One verified result.

This beta provides offline Git/TypeScript preflight, isolated combined-candidate
verification, immutable receipts and explicit compare-and-swap landing to staging.
The dashboard runs locally; the public demo uses clearly labeled fixture data.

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
Linux ARM64 and macOS architectures not exercised by CI remain experimental.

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

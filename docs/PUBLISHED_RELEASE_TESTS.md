# Native published-beta checks

`published-beta-native` executes actual v0.1.0-beta.1 assets on standard public
GitHub runners: Ubuntu 24.04 AMD64/ARM64, macOS 15 Intel/ARM64, Windows 2025 AMD64.
Node's architecture must match its matrix target. The documented Intel label
needs an allowlist for the older actionlint catalog; this is not a paid runner.
The job has contents/attestations read permissions. It never releases, replaces
assets, pushes, changes billing or invokes models. It runs for implementation
PR changes or explicit manual dispatch after integration.

Reproduce on a supported native platform using Node 22.23.5, pnpm 10.33.2, Git,
GitHub CLI and configured read authentication for the provenance API:

```sh
node scripts/published-release-smoke.mjs
```

Archive, manifest and SHA256SUMS download anonymously with byte/deadline limits.
All three must match recorded hashes/sizes and exact repository/workflow/tag/
source attestations. Moving source, dirty release provenance, wrong target,
duplicate/missing entries and checksum/name inconsistencies are refused before
extraction. The original tagged package smoke script runs in an owned temporary
harness against that archive, with credential variables removed from its child
environment. Production dependencies install with ignored scripts.

All 15 checks and command exits must pass. They cover native CLI/static analysis,
mock MCP and truthful NOT_VERIFIED outcomes, not authenticated providers or Docker
execution. No project test command falls back to the host. The existing approved-
image suite establishes that separate verification boundary.

Ignored dist/published-release-PLATFORM-ARCH.json records the immutable release,
harness commit/dirty flag/script hash, native target, asset/provenance checks and
command exits/durations without raw transcripts. CI uploads one artifact per
target, including an incomplete starting record if execution fails. Incomplete,
absent or failed reports are not PASS. Do not substitute older, rebuilt or
different-architecture evidence for an observed native run.

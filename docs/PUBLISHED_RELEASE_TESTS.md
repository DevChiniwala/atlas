# Native published-beta checks

`published-beta-native` executes explicitly selected published assets on standard public
GitHub runners: Ubuntu 24.04 AMD64/ARM64, macOS 15 Intel/ARM64, Windows 2025 AMD64.
PR compatibility checks pin v0.1.0-beta.2 to source
89dda6996e6107e34f4e992b48f5677302b00d30. Manual dispatch requires both inputs
and has no default release. Node's architecture must match its matrix target. The documented Intel label
needs an allowlist for the older actionlint catalog; this is not a paid runner.
The job has contents/attestations read permissions. It never releases, replaces
assets, pushes, changes billing or invokes models. It runs for implementation
PR changes or explicit manual dispatch after integration.

Reproduce on a supported native platform using Node 22.23.5, pnpm 10.33.2, Git,
GitHub CLI and configured read authentication for the provenance API:

```sh
git fetch origin tag v0.1.0-beta.2
ATLAS_PUBLISHED_RELEASE_TAG=v0.1.0-beta.2 ATLAS_PUBLISHED_SOURCE_SHA=89dda6996e6107e34f4e992b48f5677302b00d30 \
node scripts/published-release-smoke.mjs
```

PowerShell uses the same explicit pair:

```powershell
$env:ATLAS_PUBLISHED_RELEASE_TAG = 'v0.1.0-beta.2'
$env:ATLAS_PUBLISHED_SOURCE_SHA = '89dda6996e6107e34f4e992b48f5677302b00d30'
node scripts/published-release-smoke.mjs
```

Missing, empty or incomplete selections fail before Git or network access and
invalidate any prior successful report. There is no implicit selection of the
affected beta.1 release. Historical beta.1 checks remain available by explicitly
supplying its original tag and source; they remain functional history, not a
dependency security clearance. The selected tag must
resolve locally to that exact commit before any release query. The read-only
GitHub release API must advertise the expected eight unique assets with bounded
sizes and SHA256 digests; draft/stable/wrong-name/incomplete results are refused.
Only fixed repository download URLs are constructed, never metadata-provided URLs.
Each downloaded native/manifest/checksum file still needs exact-source/workflow
attestation. The original beta.1 source cannot be overridden.

After protected integration and actual publication, dispatch the native workflow
with the real immutable source SHA, for example:

```sh
gh workflow run published-release.yml --ref master -f release_tag=v0.1.0-beta.2 -f source_sha=89dda6996e6107e34f4e992b48f5677302b00d30
```

This immutable tag/source pair is the actual beta.2 selection used by run
47471038060. Select protected master for the corrected verifier; dispatching at
an older immutable tag runs that tag's older workflow and harness. The command executes the
read-only five-target workflow; it does not publish a release. Invalid/incomplete
selections fail before downloads and do not echo their values. Native results
do not clear dependency advisories or imply authenticated provider behavior.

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

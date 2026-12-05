# Dependency security update — 2026-12-05

The current audit flags cross-spawn 7.1.0 in the published v0.1.0-beta.1 Node
dependency tree under MCP SDK 1.32.2. The earlier 7.1.0 fix does not cover
[GHSA-w3gc-668g-rf8f](https://github.com/advisories/GHSA-w3gc-668g-rf8f): Windows
applications using malformed/non-plain command names and untrusted arguments
can be affected. This is an upstream dependency advisory; exploitation in ATLAS
has not been demonstrated. Native functional test results are not a security
clearance. Do not replace the original tag, checksums or provenance to hide it.

The source remediation pins cross-spawn 7.1.2, retaining its MIT notice. It
includes the 7.1.1 security fix plus the 7.1.2 Windows batch-directory correction.
The separate low-severity minimatch 11 cache-key advisory
[GHSA-3924-r96c-gp9w](https://github.com/advisories/GHSA-3924-r96c-gp9w)
is addressed with a targeted 11.0.10 override for the affected 11.x range. Other
minimatch major versions are not forced through an incompatible upgrade.

The frozen source lockfile audit now reports zero known advisories. The actual
MCP stdio/CLI, analyzer, package, web and license suites must pass with these
installed versions before integration. The initial failed security job is
retained. CI thresholds and branch protection are unchanged.

Published beta.1 assets remain immutable and still contain their original
dependency lockfile. A source patch does not update those downloads; a separately
versioned, verified replacement release is required before claiming patched
binary/runtime packages. The public static Site has no Node SDK runtime or
hosted MCP/Go API; this patch does not require changing its static payload.

The separately versioned [v0.1.0-beta.2 replacement](https://github.com/DevChiniwala/atlas/releases/tag/v0.1.0-beta.2)
is now public from 89dda699. All eight actual downloads/checksums/exact-source
attestations, the 238-component SBOM and five matching native package runs pass.
Site version 5 links that verified replacement. This does not clear the old beta.1 archive
or constitute an independent security certification. Neither tag/assets were replaced.

No model calls, credential capture or history upload are needed to test this fix.

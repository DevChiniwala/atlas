# Release acceptance audit

Updated 2026-11-26. This audit maps Section 20 of the master specification to
recorded evidence. It does not declare a signed or publicly published release.
The website source baseline 6a09b3c passed Linux/macOS/Windows CI; final code d9a2a05 passed clean-checkout and Linux/macOS/Windows native CI ([45759269504](https://github.com/DevChiniwala/atlas/actions/runs/45759269504)).

| Section 20 criterion | Evidence / current result |
|---|---|
| Clone and build documented commands | Baseline fresh-checkout CI passed on three OSes. Release branch clean checkout d9a2a05 passed with source_dirty=false |
| Doctor reports tools/adapters/optional OpenCrawl accurately | Extracted Windows package doctor identifies tools and analyzer and reports OpenCrawl not connected; CLI presence is not authentication evidence |
| Preflight works offline without keys | Extracted package installs pinned production dependencies offline from cache and runs both fixture cases without providers |
| Git-clean semantic conflict has actionable evidence | Real demo and analyzer tests: contract rename plus old consumer yields CONTRACT_BREAK with locations; dashboard renders changed contracts and consumers |
| Compatible candidate checks pass | Real Docker demo: individually PASS branches and compatible combined PASS; exact receipt/image/tree/policy evidence retained |
| Textual conflicts cannot auto-land | TestCandidateIsolation and verification/landing tests; no automatic landing UI |
| Required checks execute on exact tree; missing checks NOT_VERIFIED | Real Docker receipt plus policy/receipt tests; extracted static-only demo deliberately returns NOT_VERIFIED |
| Changed branch/target/policy invalidates receipt | TestLandingFencesAndCAS and real demo rejection assertions; integrity tests reject edited receipts |
| Staging update uses expected-old OID | Git transaction/CAS implementation and concurrent landing tests |
| No implicit protected-main mutation | TestProtectedAndSymbolicTargets; changes and tests confined to fixtures and codex branches |
| Agent install/uninstall preserves unrelated settings | TestSettingsPreserveAndDryRun and settings lock test; Codex is a controlled JSONL wrapper, not a write hook; authenticated runs unverified |
| Optional OpenCrawl mock works; real status honest | Offline MCP mocks cover discovery/schema variation, auth, rate limits, delay, oversized/malicious text; real deployment remains unverified |
| No sensitive history capture/transmission by default | Provider privacy/idempotency tests and explicit optional connector authorization; no model calls during this audit |
| Website/dashboard mobile and desktop with truthful data | Baseline three-engine workflow, responsive/theme, live-server and accessibility evidence; demo replies labeled; 30 axe states without serious/critical findings |
| Core integration/adversarial checks pass in CI | Baseline CI passed; new archive/helper and packaging failure tests pass locally; final release branch CI passed on Linux/macOS/Windows. Full power-loss/physical-device validation is not claimed |
| Benchmarks reproducible with raw data | pnpm bench generates 20 deterministic synthetic cases with source/OIDs/timings/environment; no real-agent productivity claims |
| Licenses/notices preserved | Local inventory: 237 components (including Go LICENSE/PATENTS), zero missing notice files. Package now includes docs/licenses and rejects incomplete inventories. CI regenerates inventory on each host |
| README/status/handoff reflect implementation | Source/package instructions distinguish production dependency installation, static-only NOT_VERIFIED and actual Docker runs; current release scope recorded in HANDOFF.md |

## Packaging gaps fixed during the audit

- Windows-target archives produced on Unix were tar data named ZIP. The Go
  standard-library helper now creates ZIP for Windows and tar.gz for Linux/macOS
  on every host, with fixed metadata and executable modes.
- Missing binaries could be silently skipped. All five targets, binary hashes,
  source revision, built dashboard and complete notice inventory are now required.
- Dependency notices were omitted from packages. Required texts and runtime
  documentation are included and listed in the payload manifest.
- Shell-built compression commands were replaced with argument-array execution.
  Staged payload symlinks are rejected. A package lock prevents concurrent writers.
  Failed packaging invalidates old success metadata rather than reporting success.

Tests use synthetic binaries only for archive/validation boundary cases; those
are not runtime evidence. Native package smoke extracts an actual compiled binary,
installs production dependencies, runs doctor and tests both fixture scenarios.
With explicit ATLAS_PACKAGE_TEST_IMAGE it also requires actual Docker FAIL/PASS,
individual PASS and stale landing assertions. Cross-compilation alone is never
reported as native execution.

## Release commands and boundaries

From a source checkout with pinned dependencies:

    pnpm --filter @atlas/web build
    node scripts/build.mjs
    node scripts/licenses.mjs
    node scripts/package.mjs
    node scripts/package-smoke.mjs

Set ATLAS_PACKAGE_OFFLINE=1 to require cache-only installation in the smoke test.
Set ATLAS_PACKAGE_TEST_IMAGE to an approved immutable local Docker image ID for
container verification. SHA256SUMS provides integrity, not publisher identity.
Artifacts are development packages; release signing keys, public deployment and
public deployment have not been authorized. No signing identity is invented.

If packaging crashes, an exclusive dist/packages/.packaging.lock may remain.
Inspect the owning process before removing that one lock manually; there is no
automatic stale-lock override or background deletion.

Next gates: record clean-checkout evidence for the release branch, run native
package smoke/notice inventory in Linux/macOS/Windows CI, review the resulting PR,
and separately validate optional authenticated services with configured credentials.

Local packaged Docker verification and all 20 benchmark cases passed. Clean-checkout reproduction: `node scripts/clean-release-check.mjs`; optional `ATLAS_AUDIT_OFFLINE=1` requires cached dependencies. The audit preserves its clone and writes docs/evidence/clean-release-check.json with the exact source SHA and commands.

Clean checkout da9aa62 passed locally (docs/evidence/clean-release-check.json). Initial macOS CI correctly failed on the published libvips 1.3.4 license-text omission. The correction retains the pinned upstream table, package README and GNU LGPLv3/GPLv3 texts, with SRI/file hashes and three regression tests. This does not waive any upstream license obligation; native build binaries are excluded. Updated native CI passed on all three operating systems.

## Verified development-package checkpoint

Code d9a2a05 is verified locally and in CI. Native extracted execution passed on Linux amd64, macOS arm64 and Windows amd64; other targets are cross-build evidence only. Per-host reports are summarized in docs/evidence/native-package-ci-summary.json, and complete workflow results in release-ci-d9a2a05.json. The clean-checkout report and clean build/package manifests record exact source IDs, commands and hashes. GitHub PR CI tested merge commit 3213d0d for head d9a2a05; local clean packages bind directly to d9a2a05. Do not conflate those commit IDs.

User authorized normal tested GitHub merges of #3/#4; integration state is recorded on those PRs. Remaining: optional live provider/OpenCrawl credentials and model-quota approval, signing/publication choices, and WSL/remaining architecture native execution. No signed/public release or broad production certification is claimed.

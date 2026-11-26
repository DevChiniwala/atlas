# Historical pre-readiness records

These records describe earlier source revisions. Current status is in HANDOFF.md.

## HANDOFF.md

# ATLAS coordination handoff

Updated 2026-11-26. Website baseline branch: `codex/dashboard-redesign`; [PR #3](https://github.com/DevChiniwala/atlas/pull/3). Implementation commits: `a3b1b49`, `0b0fc79`, `9e641c0`. The scoped local milestone is complete and CI-verified; this follow-up records its evidence. This is the authoritative current status; earlier records are archived below.

## Release audit completion

Worktree: `D:/OpenSource/repositories/atlas-codex-release`, branch `codex/release-audit`, stacked [PR #4](https://github.com/DevChiniwala/atlas/pull/4) on #3. Keep the website worktree/services separate and preserve Claude/original checkouts.

Final code d9a2a05 passed both remote runs on Linux/macOS/Windows: [45759269504](https://github.com/DevChiniwala/atlas/actions/runs/45759269504) and 45759262798. Each host built all five targets, generated its notice inventory, created target-correct archives and ran its native extracted package. Native runtime evidence covers Linux amd64, macOS arm64 and Windows amd64; Linux arm64/macOS amd64 are cross-built, not natively executed. Linux additionally passed packaged Docker and all browser/a11y suites.

Clean-checkout audit d9a2a05 passed with source_dirty=false and cache-only dependency installation. It ran 11 Go packages, 36 Node tests, vet/build/doctor, static web build, all five target builds, notice collection, packaging and extracted-package Docker checks. Exact output: docs/evidence/clean-release-check.json. Clean-source build/package manifests and SHA256 checksums are retained; the five local archives are copied to this worktree's dist/packages/. They are unsigned development packages, not a public release.

Implemented packaging corrections: Go standard-library ZIP/tar.gz with fixed metadata, executable modes and symlink rejection; mandatory five-target/hash/source/dashboard/notice validation; exclusive output lock and private staging; runtime setup instructions and retained Go/third-party notices. Tests distinguish synthetic archive payloads from actual binary execution. The initial macOS license failure was corrected with a pinned libvips 1.3.4 notice supplement, preserving the declared LGPL/GPL terms and upstream table; native build libraries are excluded. A malformed regression fixture was corrected and the complete 36-test Node suite passed before the final code push.

Evidence: docs/evidence/release-ci-d9a2a05.json, native-package-ci-summary.json, release-build-clean.json, release-packages-clean.json, package-smoke-windows-amd64.json and libvips-license-provenance.json. Section 20 map: docs/RELEASE_AUDIT.md. Benchmark rerun: 20 designed cases, 10 breaks caught and 10 compatible controls; raw times are non-isolated observations with concurrency disclosed.

The user explicitly approved merging #3, then #4 into master after current CI passes. PR #3 merged as 8c4acb4fb35aa5aee8cc6bf010021dba5556da10 using the expected tested head SHA. PR #4 was retargeted to master and the release branch updated from that merge; its candidate tree stayed identical (7986ba533170ea0d184cae13164c08ef9582660f). Current integration status and the eventual merge SHA are authoritative on PR #4. All required checks must pass on its latest head before an expected-head GitHub merge; no administrative bypass. This authorization does not include signing/publication, public deployment, model quota or real OpenCrawl workspace calls. Provider CLIs are installed; authenticated live adapter execution and a real OpenCrawl endpoint remain unverified. Private repository and offline defaults are preserved.

## Website completion

The approved local website/dashboard inspection-and-verification scope is implemented. The Go engine remains authoritative. Final code commit `9e641c064f93c56b7c5222dc72af5dbc0dd09e7f` passed CI on Linux Ubuntu 24.04, macOS and Windows: [run 45754395099](https://github.com/DevChiniwala/atlas/actions/runs/45754395099). Linux includes the fresh Docker fixture, three-browser workflow and accessibility checks. Both push and PR runs passed (45754387539 and 45754395099). Exact step results: docs/evidence/ci-inspection-9e641c0.json.

Working directory: `D:/OpenSource/repositories/atlas-codex-ui`. Keep new work/caches on D:. Preserve the original checkout and Claude's separate worktree. Use codex/* branches; concurrent agents must have separate worktrees and nonoverlapping ownership.

## Codex completed work

- Locked V2 landing design, six-scene clearly simulated demo, static guide routes, integrations and benchmark methodology. Dark/light themes and responsive navigation work without paid credentials.
- Dashboard components split by responsibility. Overview selects receipts by ID; Runs shows recorded sessions/changesets/events. Conflicts has real branch selectors, explicit static preflight, immutable input/tree evidence, diagnostics with source locations, changed contracts and cross-branch consumers. Investigation survives tab navigation; selection changes or a branch refresh detecting changed heads invalidate the report.
- Interactive SVG graph has recorded dependency/provenance edges, keyboard inspection, filters, zoom and a table alternative. Selected symbols query affected sessions and receipt coverage; errors remain visible.
- Verification retains running jobs across tabs/reloads using repository-scoped IDs, never automatically resubmits, distinguishes completion from PASS, and displays final receipts/errors. Missing jobs explain possible server restart. Receipt lookup/export and `?receipt=ID` links work beyond the recent-history list.
- Settings reads actual policy validity/hash/image/approval with names and commands withheld. Landing, policy approval, adapter installation and task/claim mutations remain explicit CLI actions.
- Authenticated GET `/api/v1/branches`, `/api/v1/policy`, `/api/v1/receipts/:id` preserve existing responses. Tests cover authorization, malformed/missing/corrupt receipts, policy change invalidation, credential omission and nonmutation of Git refs.
- Connection retry/disconnect and last refresh are visible. Token fragments are removed without losing query parameters. Theme controls synchronize and tolerate unavailable storage. Nested ledger/graph/receipt/job responses are validated; incomplete PASS evidence is rejected; polling honors Retry-After and bounds stalled reads.

## Validation and evidence

Commands are from the repository root with pinned Node 22.23.4, pnpm 10.33.2 and Go 1.27.1. `NEXT_TELEMETRY_DISABLED=1` is used for builds. No global provider config changed.

| Check | Observed result / evidence |
|---|---|
| `go test ./...`, `go vet ./...` | 10 packages pass; exact output in docs/evidence/inspection-go-tests.txt; remote CI also runs race tests |
| `go test -count=1 -v ./internal/api` | passes; inspection-api-tests.txt |
| `pnpm test` | 29 pass; analyzer/MCP/OpenCrawl/protocol/scenario tests |
| `pnpm --filter @atlas/web build` | static export and TypeScript pass |
| `node scripts/dashboard-inspection-smoke.mjs` with ATLAS_BROWSER=chromium/firefox/webkit | 19 checks per engine in final local hardening suite; JSON in dashboard-inspection-{engine}.json; API replies are explicitly mocked |
| `node scripts/website-v2-smoke.mjs` | 28 checks; viewport/theme/demo/navigation/error checks |
| `node scripts/web-smoke.mjs` | 12 checks against the actual Go server |
| `node scripts/a11y-smoke.mjs` | 9 checks |
| `node scripts/website-audit.mjs` | axe: 30 states, no serious/critical violations; not formal WCAG certification |
| `pnpm format:web:check`, `git diff --check` | pass |
| Fresh Docker `node scripts/demo.mjs` | inspection-release-demo.json: branches PASS individually, incompatible FAIL, compatible PASS; stale branch/policy and repeated land denied |

Docker requires explicit immutable ATLAS_TEST_IMAGE. ATLAS_EVIDENCE_FILE selects demo output. ATLAS_DEMO_EVIDENCE selects the live browser fixture. Never substitute mocked receipts for real execution evidence. One existing multiple-merge-base test is Git-version dependent; CI/logs distinguish skips from passes. Lighthouse reports are single local observations, not field metrics. Reticle MCP tools are unavailable; no Reticle verification verdict is claimed.

## Running locally

- `pnpm --filter @atlas/web dev --port 3001` serves development/fixture pages.
- `atlas --repo PATH open` serves the static export and live API on loopback port 7431. Use its private token URL. Never persist tokens in source, evidence or handoff.
- Existing port 3000 belongs to another app. Validate the actual executable before stopping a listener; never reuse old recorded PIDs.
- CI uses Ubuntu 24.04 and pinned Playwright. Linux installs all three engines; macOS/Windows run core tests and static build. Workflow evidence artifacts contain exact outputs.

## Remaining release boundary and next action

Final hardening CI passed. PR #3 has the final implementation and exact validation results. No feature implementation remains for this scoped local dashboard milestone. The user has granted normal GitHub merge authorization; the release audit/integration record above is current. The release audit above covers local/native packages. Further external validation requires authorization to authenticate optional providers/OpenCrawl only with the user's configured credentials, verify clean-clone packaging on supported native platforms, and obtain any needed signing/deployment authorization.

The full ATLAS release is still a development build. Public deployment, main merge, physical-device validation, formal accessibility certification, field performance, signed releases and real authenticated OpenCrawl/provider validation are not claimed. Missing credentials do not block the offline dashboard.

## History

Earlier coordination records are preserved in [original website history](docs/handoffs/2026-11-25-website-history.md), [inspection history](docs/handoffs/2026-11-26-inspection-history.md), and [website tracker history](docs/handoffs/2026-11-26-website-status-history.md), and [product status history](docs/handoffs/2026-11-26-product-status-history.md). Current trackers: docs/IMPLEMENTATION_STATUS.md and docs/WEBSITE_IMPLEMENTATION_STATUS.md. Do not read historical claims as current completion status.

Final delivery record: 9e641c0 is pushed and CI-verified; the following documentation/evidence commit changes no application, test or workflow behavior. Master integration was explicitly authorized; see PR #3/#4 for completed merge state. No public deployment performed.

Release audit update: clean checkout da9aa62 passed every documented build/package step with source_dirty=false and extracted-package Docker checks. CI caught a macOS libvips notice omission; the published package was inspected against its lockfile SRI and a pinned-version notice supplement added with three regression tests. Other missing notices still fail. Native build binaries remain excluded from runtime archives. CI must pass after this correction before distribution readiness is claimed.


## docs/IMPLEMENTATION_STATUS.md

# Implementation status

Updated 2026-11-26. **Development build; the full Section 20 release contract is not declared complete.** The approved local V2 website/dashboard milestone is implemented and locally verified. Final code 9e641c0 passed Linux/macOS/Windows CI ([45754395099](https://github.com/DevChiniwala/atlas/actions/runs/45754395099)). Current coordination: [HANDOFF.md](../HANDOFF.md).

| Area | State | Implemented and remaining |
|---|---|---|
| CLI / Git | Implemented local slice | Immutable commit snapshots, merge-tree simulation, worktree discovery, inspect/graph/recover/prune commands, stable JSON/exits; no implicit main mutation or push |
| TypeScript | Restricted analyzer implemented | Compiler-bound symbols, references, contract changes and candidate diagnostics. Unsupported configuration/dependencies yield UNKNOWN; arbitrary-language semantic safety is not claimed |
| Ledger / coordination | Implemented single-host slice | SQLite WAL/migrations, idempotent events, receipts, policy approval, tasks/intents, advisory lease epochs/fencing. No distributed locking claim |
| Verification / landing | Implemented local slice | Explicit approved pinned-image policy, bounded nonroot offline Docker checks on combined tree, immutable receipts, failed/stale receipt refusal, staging CAS and interrupted-operation recovery |
| Agent adapters | Implemented with external limits | Reversible local Claude settings/hooks and Codex JSONL process wrapper; offline subprocess/privacy/settings tests. Real authenticated providers remain unverified; hooks are bypassable |
| ATLAS MCP | Implemented | SDK stdio status/preflight/approved verify, bounded operation and input validation; real local protocol tests |
| OpenCrawl | Mock-verified optional connector | Runtime discovery, bounded TLS transport, schema mapping and redacted untrusted evidence; optional board operations require authorization. Authenticated deployment unverified and not required for offline use |
| Temporal graph | Implemented recorded-data slice | Sessions, changesets, symbols, dependencies, decisions/supersession, affected/stale/coverage queries and relational projections. No completeness guarantee or distributed consensus claim |
| Local API | Implemented | Authenticated host/origin restricted API, explicit verify/cancel jobs and read-only branches/policy/receipt lookup; policy command omission and receipt integrity tests |
| Website / dashboard | Scoped implementation complete | Locked V2 design, six-scene labeled simulation, guide/integration/benchmark routes, real preflight/conflicts/sessions/graph/policy/receipts, job recovery, themes, responsive and accessible controls. CI verified on 9e641c0 |
| Benchmarks | Limited deterministic corpus | 20 synthetic fixtures in recorded benchmark evidence; measured results and limitations retained. Not a claim about real stochastic multi-agent productivity |
| Release | Development packages verified | Prior cross-platform binaries/packages and checksums exist; current source gets native CI builds. Complete clean-clone release audit, platform dependency inventories, release artifacts/signing and any publication remain separate gates |

## Current evidence

- `go test ./...`: 10 packages pass; `go vet ./...` passes. API tests pass uncached (`inspection-api-tests.txt`). Remote native CI also runs Go race tests.
- `pnpm test`: 29 Node tests cover analyzer negative/positive/unknown outcomes, real stdio MCP, mocked OpenCrawl adversarial replies, protocol invariants and the demo state machine.
- Static export/typecheck and formatting pass. The final dashboard suite has 19 checks per Chromium/Firefox/WebKit engine (`dashboard-inspection-{engine}.json`); mock replies are explicitly labeled.
- V2 browser suite: 28 checks. Actual Go-server web smoke: 12 checks. Accessibility smoke: 9 checks. Axe: 30 states, no serious/critical findings. These are not formal accessibility or physical-device certification.
- `inspection-release-demo.json`: fresh real Docker runs with each branch PASS, incompatible combined FAIL, compatible combined PASS, and failed/stale/repeated landing refusal. Image/tree/commit/policy/check evidence is retained.
- `ci-inspection-9e641c0.json`: passed CI snapshot for final code [45754395099](https://github.com/DevChiniwala/atlas/actions/runs/45754395099), including Linux Docker/browser/a11y steps and native core/build tests on macOS/Windows.
- `inspection-session.json`: exact tested commands and source manifest. Source changes after a recorded commit require their own validation.
- Earlier clean-clone, benchmark, dependency notices and packaging evidence remain in docs/evidence. Historical logs establish only the source and environment they name.

## Remaining release gates

The next product milestone is a Section 20 release audit against the final source checkout: verify every documented installation/packaging command and supported native platform, review required adversarial coverage and licenses, build current distributable artifacts, and record each acceptance result. Real provider/OpenCrawl validation needs configured credentials; offline core and mocks remain usable without them. Any paid calls, public deployment, protected branch merge or signing identity require appropriate explicit authorization.

Public hosting, signed artifacts, real authenticated provider/OpenCrawl execution, formal accessibility certification and field performance are not claimed. Local hashes provide integrity checks, not identity signatures. The repository stays private. The user authorized normal GitHub merges of PR #3/#4 after current checks; PR #3 merged as 8c4acb4. No protection bypass or public deployment.

Historical implementation logs are preserved in [product status history](handoffs/2026-11-26-product-status-history.md); they do not override this current summary. Website details: [WEBSITE_IMPLEMENTATION_STATUS.md](WEBSITE_IMPLEMENTATION_STATUS.md).

## 2026-11-26 release packaging audit

Fixed malformed Windows archives on Unix, silent missing-target success and omitted dependency notices. Added standard-library ZIP/tar.gz helper, complete target/checksum/source validation, payload locks, native extracted-package smoke and platform CI artifact generation. Local tests pass (11 Go packages, 33 Node tests); Windows extracted production install/doctor/static demo passed. Native CI and clean-source provenance remain required before calling packages release-verified. Current criterion map: [RELEASE_AUDIT.md](RELEASE_AUDIT.md).

Release follow-up: clean checkout da9aa62 passed with clean source provenance, all 5 targets and extracted Docker verification. macOS CI exposed a libvips notice omission; a pinned-version supplement and three tests preserve correct LGPL/GPL texts and upstream notices. 36 Node tests now pass. All corrected native jobs must pass before claiming packaged release readiness.

## Verified native package checkpoint, 2026-11-26

Final code d9a2a05 passed Linux/macOS/Windows CI, including native extracted packages, per-host notices and all five cross-build targets. Linux also ran real packaged Docker and browser/a11y tests. Clean-source local reproduction passed at d9a2a05 (source_dirty=false), 11 Go packages and 36 Node tests. Ready for review in PR #4, stacked on #3. Development archives and SHA256SUMS are in dist/packages; exact source/package/native CI evidence is under docs/evidence. Unsigned/unpublished, with optional real providers/OpenCrawl, WSL and remaining native architectures explicitly unverified. Review/merge and public signing/deployment require authorization.

Integration authorization: the user approved merging PR #3 then #4 after CI. PR #3 merged as 8c4acb4; PR #4 is retargeted to master with identical candidate tree after updating its base. The PR records its final tested head and merge SHA. This does not authorize paid model calls, public deployment or signing.


## docs/WEBSITE_IMPLEMENTATION_STATUS.md

# Website implementation status

Updated 2026-11-26. The approved local website/dashboard milestone is implemented. Final response-validation hardening (9e641c0) passed Linux, macOS and Windows CI. [HANDOFF.md](../HANDOFF.md) is the current coordination document.

## Design and implementation

The user selected the kit's locked V2 design as authoritative. Source instructions/images remain under docs/design/ATLAS_FINAL_WEBSITE_KIT. The inline SVG logo is a simplified redraw of the supplied merged-path concept. The separate landing PNG is secondary inspiration.

Next.js 16.4.6 / React 19.2.3 / TypeScript 6.0.3 use static export only. Routes: home, demo, dashboard, integrations, benchmarks, docs, and six documentation guides. The landing page has the V2 headline, dashboard hero, paper problem/benchmark bands and truthful installation/security/integration content. No invented metrics or provider connection claims.

The simulated demo has six panels, chapters, keyboard/playback controls, copy fallback, diff dialog, transcript and sample-receipt eligibility tied to its candidate. The local dashboard uses actual Go API data with a clearly separate fixture mode. Branch preflight, structured conflicts, graph investigation, recorded sessions, policy projection, receipt deep links/export and persistent verification jobs work. Connection failures, stale jobs and missing evidence remain explicit. Protected actions stay in the CLI.

## Evidence

- CI for final code 9e641c0 passed Linux, macOS and Windows: [45754395099](https://github.com/DevChiniwala/atlas/actions/runs/45754395099). Linux includes Docker and browser/a11y checks.
- Final local hardening: 19 checks each in Chromium, Firefox and WebKit. Evidence: docs/evidence/dashboard-inspection-{engine}.json; mock API data is labeled.
- 28 V2 browser checks; 12 actual Go-server web checks; 9 accessibility smoke checks; axe across 30 page/theme/tab states with zero serious/critical violations.
- Static build/typecheck, formatting, 29 Node tests and 10 Go packages pass. Fresh Docker fixture has individual PASS, combined incompatible FAIL and compatible PASS, with stale receipt/landing rejection.
- Command/source manifest: docs/evidence/inspection-session.json. New fields and read-only routes are documented in docs/PROTOCOL.md and the site docs page.

This is local/CI evidence, not physical-device or formal accessibility certification. Reticle tools are not connected; verification uses Playwright and recorded evidence. No public hosting, main merge, paid calls or global provider config changes occurred.

## Next action and limits

The local milestone is complete. Review PR #3 and obtain merge authorization; then perform the broader product release audit separately. Real authenticated provider/OpenCrawl validation, signed releases, physical-device testing, public domain/hosting and field Core Web Vitals remain unverified. Historical tracker entries are archived in docs/handoffs/2026-11-26-website-status-history.md.


## docs/RELEASE_AUDIT.md

﻿# Release acceptance audit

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
Artifacts are development packages; release signing keys and public deployment have not been authorized. No signing identity is invented.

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

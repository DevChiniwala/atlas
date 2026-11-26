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

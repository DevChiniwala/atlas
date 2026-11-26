# ATLAS coordination handoff

Updated 2026-11-26. Website baseline branch: `codex/dashboard-redesign`; private draft [PR #3](https://github.com/DevChiniwala/atlas/pull/3). Implementation commits: `a3b1b49`, `0b0fc79`, `9e641c0`. The scoped local milestone is complete and CI-verified; this follow-up records its evidence. This is the authoritative current status; earlier records are archived below.

## Active release audit

Worktree: `D:/OpenSource/repositories/atlas-codex-release`, branch `codex/release-audit`, based on 6a09b3c. The website worktree and its services remain separate. Do not mutate either Claude worktree or the original checkout.

Implemented packaging corrections: real ZIP/tar.gz by target OS, standard-library archive helper with fixed metadata/executable modes and symlink rejection, fail-closed target/hash/source/license validation, private staging/lock, included notices/dashboard/runtime instructions, native extracted-package smoke and three-OS CI wiring. Full local checks pass: 11 Go packages and 36 Node tests. The extracted Windows package passed an offline production install, doctor and static conflict/control demo. Actual extracted-package Docker verification passed (individual PASS, incompatible FAIL, compatible PASS, stale/repeated landing denied). Full checks, 12 web and 9 accessibility smoke checks, and the 20-case benchmark rerun passed. Clean-source/native CI results are the remaining active gates.

Current acceptance map: docs/RELEASE_AUDIT.md. Publishing, signing and protected-branch merge remain explicit separate actions. Optional provider CLIs are installed but authenticated sessions are not verified; no credits or remote history calls were used.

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

Final hardening CI passed. PR #3 has the final implementation and exact validation results. No feature implementation remains for this scoped local dashboard milestone. Review and merge authorization is the next boundary. The next product milestone is the broader Section 20 release audit: authenticate optional providers/OpenCrawl only with the user's configured credentials, verify clean-clone packaging on supported native platforms, and obtain any needed signing/deployment authorization.

The full ATLAS release is still a development build. Public deployment, main merge, physical-device validation, formal accessibility certification, field performance, signed releases and real authenticated OpenCrawl/provider validation are not claimed. Missing credentials do not block the offline dashboard.

## History

Earlier coordination records are preserved in [original website history](docs/handoffs/2026-11-25-website-history.md), [inspection history](docs/handoffs/2026-11-26-inspection-history.md), and [website tracker history](docs/handoffs/2026-11-26-website-status-history.md), and [product status history](docs/handoffs/2026-11-26-product-status-history.md). Current trackers: docs/IMPLEMENTATION_STATUS.md and docs/WEBSITE_IMPLEMENTATION_STATUS.md. Do not read historical claims as current completion status.

Final delivery record: 9e641c0 is pushed and CI-verified; the following documentation/evidence commit changes no application, test or workflow behavior. No main merge or deployment performed.

Release audit update: clean checkout da9aa62 passed every documented build/package step with source_dirty=false and extracted-package Docker checks. CI caught a macOS libvips notice omission; the published package was inspected against its lockfile SRI and a pinned-version notice supplement added with three regression tests. Other missing notices still fail. Native build binaries remain excluded from runtime archives. CI must pass after this correction before distribution readiness is claimed.

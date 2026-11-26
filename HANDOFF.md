# ATLAS coordination handoff

Updated: 2026-11-25. Current implementation baseline: `c243f76` on `codex/dashboard-redesign`, private PR #3. This document supersedes the historical scaffold descriptions.

## Current state

The V2 website, six-scene simulated demo, static guide routes, interactive graph, and basic live verification dashboard are implemented. The full inspection-and-verification workflow is **in progress**, not complete. The Go engine remains authoritative. Public hosting, authenticated provider/OpenCrawl validation and production readiness are not claimed.

Working directory: `D:/OpenSource/repositories/atlas-codex-ui`. Preserve the original checkout and Claude's separate worktree. Use D: for all caches and new work. Never mutate another agent's uncommitted work.

## Verified baseline

- 10 Go packages passed; one existing multiple-merge-base test skipped on the local Git version.
- 29 Node tests, 28 V2 browser checks, 12 live web checks and 9 accessibility smoke checks passed.
- Axe: 30 page/theme/tab states without serious/critical violations.
- Real Docker demo: incompatible candidate FAIL, compatible PASS; branches pass individually.
- Static export, typecheck, formatting and license inventory passed.
- CI passed Linux Ubuntu 24.04, macOS and Windows: https://github.com/DevChiniwala/atlas/actions/runs/45600228164 .
- Lighthouse results are single local observations, not field performance or accessibility certification.

Exact evidence lives in docs/evidence. Never reuse these counts as proof of later changes.

## Active implementation contract

Scope: complete local inspection and verification. Keep landing, policy approval, adapter installation and task/claim mutations as explicit CLI actions. Preserve existing API responses and static export. Add only authenticated read-only APIs for branches, current policy and receipt lookup.

| Priority | Work | Owner | Acceptance |
|---|---|---|---|
| 1 | Branch, policy and receipt GET APIs | Backend implementer, isolated worktree | Authentication, malformed inputs, redaction, digest integrity and no ref mutations tested |
| 2 | Branch selection and real preflight view | Codex | Git-clean contract break exposes exact commits and diagnostics without executing checks |
| 3 | Distinct conflicts, runs and graph investigation | Codex | Recorded relationships, affected sessions and receipt coverage are inspectable; no invented edges |
| 4 | Complete receipt detail and stable selection | Codex | Select by ID, inspect/export exact evidence, open older receipts directly |
| 5 | Persistent verification jobs and connection handling | Codex | Tab/reload survival, no duplicate submission, honest restart/auth/cancellation errors |
| 6 | Read-only settings and site controls | Codex | Actual policy status, CLI guidance, synchronized themes, copy fallback, valid links |
| 7 | Expanded tests and PR delivery | Integrator | Real Docker workflow, Chromium/Firefox/WebKit, responsive/a11y checks, CI evidence |

Backend work must use a separate worktree if Claude and Codex are active concurrently. If Claude is unavailable, Codex completes backend work sequentially; do not block waiting for another agent. The integrator owns this handoff and protocol documentation updates.

## API truth

GET /api/v1/health returns `{"status":"ok","version":"1"}`. All other API routes require the existing bearer token and host/origin validation. Existing preflight, verification, job cancellation, graph, tasks, agents, changesets and decisions routes are documented in docs/PROTOCOL.md.

Inspection additions: GET /api/v1/branches, GET /api/v1/policy, GET /api/v1/receipts/:id. Backend handlers and live dashboard wiring are implemented. API regression tests and Chromium workflow checks pass; broader cross-browser validation remains pending. No arbitrary repository paths or execution are accepted by these routes. A receipt PASS is historical check evidence, not current landing authorization.

## Running and testing

Use Node 22, pinned pnpm and Go 1.27.1. From the repository root:

```text
pnpm --filter @atlas/web dev --port 3001
pnpm --filter @atlas/web build
go test ./...
go vet ./...
pnpm test
pnpm format:web:check
node scripts/website-v2-smoke.mjs
node scripts/web-smoke.mjs
node scripts/a11y-smoke.mjs
node scripts/website-audit.mjs
```

Port 3001 is the development/fixture site. The static export served by `atlas --repo PATH open` on loopback port 7431 supports the live API. Use its private token URL; never commit tokens. Do not use stale PIDs to stop processes. Port 3000 belongs to another application.

Docker tests require an explicit immutable ATLAS_TEST_IMAGE. Browser tests require fresh fixture evidence; ATLAS_DEMO_EVIDENCE selects the input evidence file. CI is pinned to Ubuntu 24.04 because Playwright 1.58.2 does not support the newer ubuntu-latest image.

## Boundaries and history

No main merge, public deployment, paid model calls, secret uploads or global configuration edits. Preserve fixture/live separation and return UNKNOWN/NOT_VERIFIED when evidence is absent. Update this document after each slice with exact tests and remaining work.

Historical Claude/Codex completion records are preserved in [the archived handoff](docs/handoffs/2026-11-25-website-history.md). The current website tracker is docs/WEBSITE_IMPLEMENTATION_STATUS.md; product-wide status is docs/IMPLEMENTATION_STATUS.md.

## Codex completed work � inspection API slice, 2026-11-25
Implemented authenticated GET branches/policy/receipts lookup in internal/api/inspection.go, integrated after method enforcement in server.go. Added inspection_test.go for authentication, malformed/missing receipt IDs and digest rejection. Consolidated this handoff and archived previous history. `go test ./internal/api` passed. Dashboard integration, branch/policy-specific tests and expanded browser matrix are still pending; do not treat this backend slice as full workflow completion.
`go test ./...` passed all 10 packages (some cached); `go vet ./...` and `git diff --check` passed. Output: docs/evidence/inspection-go-tests.txt. Changes remain uncommitted on codex/dashboard-redesign at c243f762e1c297d3f8529e602aa4fb83c3701e19. Next: branch/policy tests, then live preflight and receipt UI.


## Codex completed work - live inspection dashboard, 2026-11-25

Implemented in the current uncommitted batch:
- Conflicts: local branch enumeration, explicit static preflight, immutable commit/report display; changing either selection invalidates the displayed report. Unsupported branch spelling is disabled, not silently rewritten.
- Settings: observed policy validity, immutable image, original policy hash and approval; command content withheld.
- Verification: durable receipt lookup, full JSON evidence/export, ID-based receipt selection, repository-scoped job ID persistence, tab/reload recovery without resubmission, explicit missing-job state and completed receipt/error display. Historical PASS does not authorize landing.
- Runs: recorded sessions and their changeset commits/receipt IDs. Graph: selected-symbol affected sessions and coverage queries. Both reflect bounded recorded data.
- Theme controls synchronize through the document theme and tolerate unavailable storage. Token removal preserves URL query parameters.
- Added inspection API tests and scripts/dashboard-inspection-smoke.mjs; added the new browser suite to existing Linux CI (CI has not yet run on this batch).

Validation on this batch: static export/typecheck passed; API tests passed uncached; 8 mocked-API browser checks, 28 V2 checks, 12 real local-server smoke checks and 9 accessibility smoke checks passed. Evidence files in docs/evidence include inspection-api-tests.txt and dashboard-inspection-browser.json. Mocked browser responses are explicitly labeled and do not replace the live-server tests.

Current remaining release work (updated 2026-11-26):
1. Targeted graph-query failure, expired-authentication and unavailable-storage checks now pass in all three engines. The main dashboard workflow now passes Chromium, Firefox and WebKit.
2. Finish review of current source/evidence changes, commit/push the checkpoint and inspect remote CI before claiming release readiness.
3. Public deployment and authenticated provider/OpenCrawl validation remain outside the verified local scope.

Completed since the previous batch: receipt URL deep links, nested graph/receipt rendering validation, structured diagnostics/contracts/consumer presentation, and preservation of conflict investigation across tab navigation. Fresh Docker validation status is recorded below when it finishes.

No external credentials block the remaining local work. Production provider/OpenCrawl validation remains separately unverified. Original and Claude worktrees remain untouched.

Follow-up: retry/disconnect and last-refresh controls implemented; disconnect removes the live projection before showing fixture data. Nested ledger rows are validated. Browser checks now include missing-job/server-restart recovery and disconnect (8 checks total). All 10 Go packages and all 29 Node tests passed.

Final batch validation: all listed checks passed, including axe across 30 states with zero serious/critical findings. Exact command and changed-file manifest: docs/evidence/inspection-session.json. Changes remain uncommitted at c243f762e1c297d3f8529e602aa4fb83c3701e19; no push or new CI run claimed.


## Codex completed work - cross-browser inspection, 2026-11-26
- ReceiptLookup now loads `?receipt=ID` automatically, validates nested rendered fields and aborts stale/unmounted requests. Dashboard opens Verification for those links; receipt lookups update the URL without exposing bearer tokens.
- ConflictEvidence renders immutable commits, compiler diagnostics with locations, changed contracts, consumer references and analyzer limitations. Raw JSON remains available. Conflicts stays mounted while navigating tabs.
- Graph projection validates the nested fields used by the UI before accepting a response.
- Cross-browser script now supports Chromium/Firefox/WebKit; 15 checks passed in EACH engine, including receipt export content equality, receipt deep links, conflict consumers, tab persistence, reload recovery and missing-job handling. CI includes all three engines.
- Static export/typecheck, 28 website checks, 12 live-server smoke checks, 9 accessibility smoke checks and axe across 30 states passed on this source. `pnpm format:web:check` and `git diff --check` passed.
- New evidence: docs/evidence/dashboard-inspection-chromium.json, dashboard-inspection-firefox.json, dashboard-inspection-webkit.json. This is local evidence; remote CI is not claimed.

2026-11-26 final local result: fresh Docker demo passed (incompatible FAIL; compatible PASS; individual branches PASS; stale branch/policy and repeated landing denied). Evidence: docs/evidence/inspection-release-demo.json. Dashboard workflow: 15 checks per browser across Chromium, Firefox and WebKit, including expired authentication and blocked storage. Implementation checkpoint a3b1b49 is committed and pushed; remote CI remains pending.

Delivery: a3b1b49 pushed to codex/dashboard-redesign / private draft PR #3. Follow-up graph-query failure test passed on all three browsers (15 checks each). The scoped local dashboard workflow is implemented and locally verified. Remote CI must pass before release readiness; no main merge or deployment performed.

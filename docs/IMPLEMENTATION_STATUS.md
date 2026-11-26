# Implementation status

Updated 2026-11-26. **Development build; Section 20 is not fully satisfied.** The scoped local V2 website/dashboard is implemented. Commit 0b0fc79 passed Linux/macOS/Windows CI ([run 45753464758](https://github.com/DevChiniwala/atlas/actions/runs/45753464758)); final response-validation hardening awaits its own CI result. See HANDOFF.md for current evidence and release boundaries. Dated entries below preserve history and do not override this status.

| Area | State | Implemented / remaining |
|---|---|---|
| CLI / Git | Implemented | init, doctor (provider version probe), status, isolated merge-tree, immutable snapshots, JSON exits, inspect (branch graph view), graph (affected/stale/coverage queries), prune (retention policy with --older-than); cross-platform build (`scripts/build.mjs` with SHA256 checksums); standalone packaging (`scripts/package.mjs`: 5-platform archives with SHA256SUMS) |
| TypeScript | Restricted slice implemented | Compiler symbols, references, contract changes and candidate diagnostics; external packages and complex configurations yield UNKNOWN |
| Ledger | Implemented | SQLite WAL, numbered migrations (v3: graph tables), idempotent events, immutable receipts, policy approvals, snapshot facts; retention policy (Prune: deletes old non-critical events, orphan facts) with unit test |
| Verification / landing | Implemented | Explicit approval, pinned image, bounded nonroot offline container, receipts bound to tree/OIDs/policy, stale refusal, staging transactional CAS; landing journal reconciliation and repository-scoped expired-container recovery; explicit expired scratch cleanup; adversarial tests (Unicode paths, injection attempts, flag dangles, prune args, cancelled context during snapshot, submodule rejection, multiple merge base rejection) |
| Coordination | Implemented | Tasks, versioned intents, advisory leases, epochs, clock rollback fencing; deterministic advisory intent-conflict query; lease-bound authorization (active non-expired claim blocks other agents' intents) with unit test |
| Agent adapters | Partial | Claude metadata hooks and reversible local settings merge; Codex explicit JSONL wrapper; fake subprocess lifecycle/privacy/duplicate tests pass; authenticated providers unverified |
| ATLAS MCP | Implemented | Real SDK stdio status/preflight/verify tools; verify requires pre-approved policy, not read-only annotated, 10-minute timeout; argument injection rejected; 16/16 MCP tests pass |
| OpenCrawl | Partial | Runtime discovery, conservative schema mapping, bounded TLS transport, untrusted redacted search, mocks; doctor reports verified/unverified/not-connected status from persisted connection state; board posting module (`board.mjs`: postRisk, postVerification, enrichTask, attachDecisions) with 5 mock tests; preflight enriched with stale decisions from graph; board posting gated behind explicit authorization; real deployment verification remains |
| Temporal graph | Implemented | Sessions, changesets, typed symbols/edges/decisions in SQLite graph tables; PopulateFromVerification extracts analyzer evidence into graph; AffectedAgents, StaleDecisions, ReceiptCoverage queries; decision supersede on signature change; idempotent population; CLI `graph affected/stale/coverage` and `inspect --branch`; API endpoints `/api/v1/graph`, `/api/v1/graph/affected`, `/api/v1/graph/stale`, `/api/v1/graph/coverage`; resource-scoped API: `/api/v1/tasks`, `/api/v1/agents`, `/api/v1/changesets`, `/api/v1/decisions`; 12 unit tests covering migration safety, population, all 3 queries, staleness, compatible evolution, disconnected agents, missing evidence, idempotency, and full graph view |
| Web / dashboard | Partial | Static Next export, themes, responsive labeled demo, real ledger, authenticated asynchronous verify/cancel API; accessibility smoke test (`scripts/a11y-smoke.mjs`: h1, alt attrs, skip-link, lang, button names, focus styles, theme toggle); full browser/platform matrix remain |
| Benchmark | Synthetic slice implemented | 20 deterministic cross-file cases, raw sources/OIDs/timings; no general real-agent performance claim |
| Release | Partial | Pinned dependencies, installed Windows dependency notices, CI workflow, cross-platform build with SHA256 checksums (5 targets), standalone packaging archives (5 × 61 files with SHA256SUMS), `ATLAS_GO` env var support; fresh evidence: checks.json (10 Go packages + 26 Node tests + Next build), linux-race.json (race detector clean), web-smoke.json (12 checks), a11y-smoke.json (9 checks); no remote CI execution, macOS/WSL native validation, signed artifacts or published release |

## Evidence and reproduction

- `docs/evidence/benchmark.json`: 20 cases; 10 expected breaks detected, 10 compatible controls, zero unknowns in this limited corpus. One timing sample per case. Run `pnpm bench`.
- `docs/evidence/offline-demo.json`: actual Docker checks, separately green inputs, incompatible combination FAIL and compatible combination PASS. Exact image/tree/commit/policy/check records. Run `scripts/demo.mjs` with `ATLAS_TEST_IMAGE` as documented in README.
- `docs/evidence/web-smoke.json` and PNGs: real headless Chrome desktop/mobile, themes, toggle, ledger, keyboard skip link, authentication. Run `node scripts/web-smoke.mjs` after the container demo and web build.
- Go tests cover Git conflicts/dirty preservation, ledger idempotency, claim fencing, provider privacy/settings, API authorization, receipt tampering/staleness and concurrent landing CAS. Some landing unit tests use **synthetic receipts solely for preconditions**, not as execution evidence.
- Node tests cover compiler positive/negative/unknown cases, real stdio MCP, and mocked OpenCrawl schema/auth/rate/timeout/size/injection cases.
- `node scripts/check.mjs` captures exact local commands/results in `docs/evidence/checks.json`. Workflow definitions are not remote CI evidence.

## Remaining release work

Protocol schemas include 6 graph entity definitions with validation tests. Resource-scoped API routes close the spec gap. OpenCrawl board module is wired but gated behind authorization. Remaining: real OpenCrawl deployment verification, multi-platform release packaging, and the Section 20 audit. Do not mark all acceptance criteria satisfied.

No credentials are required for continued local development. Real provider/OpenCrawl tests need a configured service and explicit authorization for any paid operation. Publishing/pushing/deployment has not been authorized.

## Latest verification checkpoint

- Local source checkpoint: `799c53e5a03dbda2aa72c14a2d73a16d3ae4528f`. A fresh clone at `D:\OpenSource\repositories\atlas-clean-799c53e` installed dependencies with `pnpm install --offline --frozen-lockfile --ignore-scripts` (zero downloads), then passed Go tests/vet/build, 13 Node tests, Next build, doctor and the offline demo. Exact outputs: `docs/evidence/clean-clone-checks.json`. Subsequent coordination/API hardening is tested separately and is not covered by that earlier clone hash.
- `docs/evidence/container-tests.txt`: real nonroot/network-disabled/read-only-root checks, failing command, missing executable, timeout, cancellation, bounded/redacted logs, and missing Docker refusal passed. Command: `go test -v -count=1 ./internal/verification -run 'TestContainerDenialsAndIsolation|TestMissingDockerNeverFallsBackToHost'` with explicit `ATLAS_TEST_IMAGE`.
- `docs/evidence/linux-race-tests.txt`: `docker run --rm --mount type=bind,src=<checkout>,dst=/src,readonly --workdir /src golang:1.27.1 go test -race -count=1 ./...` passed. This is Linux-in-Docker unit/race evidence, not native macOS/WSL release validation.
- Browser smoke now includes explicit verification job submission and cancellation (12 checks, zero page errors).
- Regression tests exposed and fixed an `io.Copy` fast-path bypass of output limits and concurrent Windows Git-object publication. These failures are not being counted as passing evidence; the stored container log is the passing rerun.
Recovery tests now exercise dry-run versus apply, mismatched targets, idempotency, real expired-container removal, and cross-repository exclusion. Recovery does not mutate refs or claim an interrupted Git transaction succeeded.

Protocol v1 now includes tested policy/report/receipt JSON schemas. Full entity/event/graph schemas remain incomplete. Recovery approval is logged before cleanup, and recovery only records observations or removes explicitly owned expired containers.

Owned scratch recovery now validates canonical temporary-root containment, matching repository markers, expiry, and nonsymlink paths. Symlink and outside-root denial tests are included. This is explicit recovery, not a background reaper or a same-user privilege boundary.

## 2026-11-25 session evidence

- `docs/evidence/checks.json`: Go tests/vet/build (10 packages), 26 Node tests (all passing, no skips) and production Next build passed. `ATLAS_GO` env var now supported for custom Go path.
- `docs/evidence/core-final.json`: final `go test -v -count=1 ./...` passed all ten Go packages, including real container isolation/recovery, Windows scratch symlink-denial tests, adversarial gitops (cancelled context, submodule rejection, multiple merge base detection), and prune retention; no skips.
- `docs/evidence/agent-final.json`: subsequent capability correction passed the agent package; native intent capability is false for both providers. Binary rebuilt successfully.
- `docs/evidence/linux-race.json`: reproducible Linux race runner passed all 10 packages with `-race` flag in Docker (`golang:1.27.1`). Run `node scripts/linux-race.mjs`.
- `docs/evidence/web-smoke.json`: 12 real Chrome checks passed with no page errors (desktop, mobile, themes, ledger, verify, cancel, skip link, auth).
- `docs/evidence/a11y-smoke.json`: 9 accessibility checks passed (h1, alt attrs, skip-link, lang, button names, focus styles, dashboard buttons, contrast, theme toggle).
- `atlas recover` and `atlas recover --apply` were exercised against the generated compatible fixture: empty pending attempts/resources, no refs modified, explicit approval/outcome journaled.
- Cross-platform build: 5 binaries (linux/amd64, linux/arm64, darwin/amd64, darwin/arm64, windows/amd64) with SHA256 checksums in `dist/manifest.json`.
- Standalone packaging: 5 archives (61 files each) with `SHA256SUMS` in `dist/packages/`.
- Dependency inventory remains 132 installed packages with preserved notices and no missing notice entries; cross-platform release inventories remain required.

PR #1 (temporal graph + protocol schemas + coordination) and PR #2 (resource-scoped API + OpenCrawl board + adversarial tests + packaging) are both merged to master. All locally-implementable features are complete. Remaining release work: real OpenCrawl deployment verification, macOS/WSL native validation, code signing, and authorized remote CI/publication. None of those is being claimed complete.
## 2026-11-25 Codex locked-V2 frontend batch

Frontend work continues on `codex/dashboard-redesign`, isolated from Claude's checkout. Implemented V2 landing composition, interactive six-scene sample, responsive navigation, modular dashboard graph with session/contract provenance, and API/configuration documentation. Fixed failed live graph loads retaining sample data. Backend contracts unchanged.

Verified: static export/typecheck; `go test ./...` (10 packages); `pnpm test` (26 tests); Docker demo (individually green branches, incompatible FAIL, compatible PASS); `node scripts/web-smoke.mjs` (12); `node scripts/a11y-smoke.mjs` (9); `node scripts/website-v2-smoke.mjs` (23). Fresh screenshots and JSON results are under `docs/evidence/`.

The earlier blanket statement that all locally implementable work is complete does not cover the newly supplied V2 website kit. That kit remains **partial**, with remaining panel polish, dedicated static routes, accessibility audits and dashboard extraction tracked in [WEBSITE_IMPLEMENTATION_STATUS.md](WEBSITE_IMPLEMENTATION_STATUS.md). No deployment, release-readiness claim or paid integration run was made.

## 2026-11-25 local-preview plan completion

The planned local website milestone is implemented: scenario reducer and receipt matching, six panels, workflow stages, extracted live dashboard controls/polling, graph table alternative, six static guide routes plus integrations and benchmarks, expanded CI browser checks and measured accessibility/performance audits. Details and limitations are in WEBSITE_IMPLEMENTATION_STATUS.md. No Go API/schema change, public deployment, main merge, or authenticated model/OpenCrawl validation is claimed.

Evidence: 10 Go packages passed (one existing multiple-merge-base test skipped on this Git version); 29 Node tests; 28 V2 browser checks; 12 existing web and 9 a11y smoke checks; 30 axe states without serious/critical violations; real Docker demo; static export/typecheck/formatting; local Lighthouse reports. The product-wide release contract is still broader than this website milestone.

### 2026-11-25: read-only inspection API slice
Implemented branches, policy projection and durable receipt lookup; existing API responses unchanged. Focused `go test ./internal/api` passed. Receipt authentication, malformed ID, missing record and integrity rejection tested. Branch enumeration and policy projection need additional focused tests. Frontend wiring and complete live workflow remain partial. No deployment or new release claimed.
Follow-up validation: go test ./... passed all 10 packages (some cached), go vet ./... passed; output preserved in docs/evidence/inspection-go-tests.txt. No frontend files changed or browser checks rerun in this slice.


## Live inspection dashboard batch (2026-11-25)
Implemented authenticated branches/policy/durable receipt APIs and connected dashboard preflight, policy status, receipt lookup/export, stable receipt selection, recorded sessions and graph evidence queries. Verification jobs survive tab switches/reloads using repository-scoped IDs; missing jobs do not auto-resubmit. Theme controls now synchronize and tolerate unavailable storage.
Passed: API tests uncached, Next static build/typecheck, 8 mocked-API workflow checks, 28 V2 browser checks, 12 local-server smoke checks, 9 accessibility smoke checks. Evidence: docs/evidence/inspection-api-tests.txt and dashboard-inspection-browser.json plus existing smoke JSON reports.
Still partial: remaining nested graph/receipt response validation, receipt deep links, richer conflict rendering and Firefox/WebKit matrix. No public deployment or complete release readiness claimed. See HANDOFF.md for the next ordered tasks.

Follow-up: retry/disconnect and last-refresh controls implemented; disconnect removes the live projection before showing fixture data. Nested ledger rows are validated. Browser checks now include missing-job/server-restart recovery and disconnect (8 checks total). All 10 Go packages and all 29 Node tests passed.

Final batch validation: all listed checks passed, including axe across 30 states with zero serious/critical findings. Exact command and changed-file manifest: docs/evidence/inspection-session.json. Changes remain uncommitted at c243f762e1c297d3f8529e602aa4fb83c3701e19; no push or new CI run claimed.


## 2026-11-26 cross-browser inspection completion
Receipt deep links, nested graph/receipt rendering validation, structured conflict diagnostics/contracts/consumers, and retained conflict investigation are implemented. `pnpm --filter @atlas/web build` passed; dashboard-inspection-smoke passed 15 checks each with ATLAS_BROWSER=chromium, firefox and webkit. Website V2 28 checks, live-server 12 checks, accessibility smoke 9 checks and axe 30 states passed. Evidence: dashboard-inspection-{chromium,firefox,webkit}.json. Remote CI/release readiness and additional failure-path coverage remain unverified; see current HANDOFF.md.

2026-11-26 final local result: fresh Docker demo passed (incompatible FAIL; compatible PASS; individual branches PASS; stale branch/policy and repeated landing denied). Evidence: docs/evidence/inspection-release-demo.json. Dashboard workflow: 15 checks per browser across Chromium, Firefox and WebKit, including expired authentication and blocked storage. Implementation checkpoint a3b1b49 is committed and pushed; remote CI remains pending.

Delivery: a3b1b49 pushed to codex/dashboard-redesign / private draft PR #3. Follow-up graph-query failure test passed on all three browsers (15 checks each). The scoped local dashboard workflow is implemented and locally verified. Remote CI must pass before release readiness; no main merge or deployment performed.

## 2026-11-26 final dashboard hardening

Shared receipt/job validation rejects malformed evidence before rendering and disallows PASS with absent/failed checks. Read polling uses timeouts and honors Retry-After. Refreshing branches clears reports whose recorded refs changed. Live form controls use theme tokens. Site API documentation covers branches, policy and durable receipts. Final local dashboard suite: 19 checks per Chromium/Firefox/WebKit engine, with mobile screenshots and error-path coverage. Previous CI 0b0fc79 passed all three operating systems; the final code commit requires its own remote check. Current completion and remaining broader release work are consolidated in HANDOFF.md.

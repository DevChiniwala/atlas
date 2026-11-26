# Website implementation status

Updated 2026-11-25. Working branch: `codex/dashboard-redesign`, based on `2d3db9c`.

## Design authority and inventory

The user selected the kit's locked V2 design over the separately supplied landing PNG. Original supplied instructions and images are preserved under `docs/design/ATLAS_FINAL_WEBSITE_KIT/`. The separate PNG is secondary inspiration. The inline SVG mark is a simplified redraw of the supplied merge-path concept, not an exact reproduction of its raster typography.

Existing stack: Next.js 16.4.6, React 19.2.3, TypeScript 6.0.3; static export only. Existing routes `/`, `/dashboard/`, `/docs/`; this batch adds `/demo/`. No dependencies, Go handlers, API contracts, execution permissions, analytics, or hosted services were added. The Go server remains the authority for live verification.

## Implemented this batch

- V2 headline, dark dashboard hero, warm paper problem and benchmark-methodology bands, four-stage workflow, six capability cards, developer comparison, and closing CTA. No fabricated measurements.
- Dark/light tokens, supplied-logo concept redraw, sticky header, keyboard-operable product disclosure and native mobile navigation dialog.
- Six-scene simulated demo with chapters, next/back/replay, explicit play/pause (never autoplay), URL scene selection, arrow-key navigation, copy evidence and native diff dialog. Only the last simulated scene displays eligibility. It never requests a real landing or verification.
- Dashboard types, fixtures, sidebar, overview, runs, settings and graph separated into modules. Remaining polling and verification form remain in the page controller.
- SVG graph with recorded session nodes, contract nodes, dependency arrows and distinct dashed changeset provenance links; keyboard inspection, filtering, bounded zoom and stale-decision styling. No inferred edges invented for presentation.
- Live graph loading/errors separated from fixture state: unavailable live data never masquerades as example contracts.
- Getting-started navigation plus local API and approved-policy reference grounded in `docs/PROTOCOL.md`.
- Browser regression harness checks eight viewport widths in both themes, scene transitions, modal dismissal, keyboard navigation, graph operations and failed live graph requests.

## Verification

Commands from repository root, using local Node 22.23.4 and Go 1.27.1:

```text
pnpm install --offline --frozen-lockfile --ignore-scripts
go test ./...
pnpm test
go build -o bin/atlas.exe ./cmd/atlas
pnpm --filter @atlas/web build
node scripts/demo.mjs
node scripts/website-v2-smoke.mjs
node scripts/web-smoke.mjs
node scripts/a11y-smoke.mjs
git diff --check
```

The demo uses `ATLAS_TEST_IMAGE` set to the installed `atlas-verifier:dev` image ID and `ATLAS_EVIDENCE_FILE=docs/evidence/offline-demo.json`. Both branches pass individually; the incompatible candidate fails and cannot land; the compatible candidate passes. Fresh receipts and immutable IDs are in that JSON. These are real container runs, separate from the browser simulation.

Go: all 10 packages passed. Node: 26 tests passed, no skips. Static export and TypeScript checking passed. Browser evidence is in `docs/evidence/website-v2-smoke.json` (23 checks), `web-smoke.json` (12 checks), and `a11y-smoke.json` (9 checks), with corresponding screenshots. Accessibility smoke is not a complete WCAG audit. Race tests were not rerun for this frontend-only batch.

## Current completion and limits

The approved **local-preview-first implementation** is complete and locally verified. This is not a declaration that the full ATLAS product is production-ready or publicly deployed.

Completed follow-up: centralized scenario reducer and tree-bound sample receipt eligibility; distinct six demo panels; accessible activity transcript; stage tabs; dedicated guide, integrations and benchmark routes; extracted verification/receipt/polling components; persistent request errors; graph table alternative; readable formatting; icon metadata; CI browser/audit wiring.

Still outside this local milestone: public hosting/domain configuration, main-branch merge, physical-device and Firefox/WebKit validation, field Core Web Vitals, formal accessibility certification, large-scale graph performance guarantees, and real authenticated provider/OpenCrawl validation. SVG grid layout is intentional; no force layout or drag editing is claimed. All demo receipt identifiers remain explicitly sample data.

## Reference audit

On 2026-11-25 the public [Memorable](https://www.memorable.sh/) and [gitta](https://gitta.io/) pages were accessible for text-level reference inspection. Progressive mechanism explanations and inspectable concrete examples informed structure; no artwork/code or comparative claims were copied. [Luminary](https://meetluminary.ai/) and [OpenCrawl](https://getopencrawl.com/) could not be retrieved with the browsing tool; their animation and visual behavior were not independently verified. The supplied audit is retained verbatim as user-provided design context.

Next milestone: review the running local site and PR, then decide on public hosting separately.

## Local preview checkpoint

The Next development preview is running at http://127.0.0.1:3001 (process 3528). Real Chrome navigation returned HTTP 200 for /, /demo/, /docs/, and /dashboard/ with their expected headings. The dashboard on this origin is fixture mode, not the authenticated Go API. Restart from web with: pnpm dev --port 3001. Stop only the recorded process after verifying its identity. No public deployment occurred. Remaining V2 implementation and expanded QA are still pending.


## Final local validation, 2026-11-25

- `go test -v -count=1 ./...`: 10 packages passed with real Docker image configured. One existing test, `TestMultipleMergeBasesRejected`, skipped because this Git version resolves its fixture to one merge base. Raw output: `docs/evidence/v2-go-tests.txt`.
- `go vet ./...`, Go binary build and Next static export/typecheck passed (`checks.json`).
- `pnpm test`: 29 tests passed, zero skips (`v2-node-tests.txt`), including invalidated/missing/failing sample receipt and playback/replay invariants.
- `pnpm format:web:check`: passed.
- `node scripts/demo.mjs` with immutable local Docker image: negative candidate FAIL, compatible PASS, each input individually PASS; stale/refusal/landing checks passed.
- `node scripts/web-smoke.mjs`: 12 checks; `node scripts/a11y-smoke.mjs`: 9 checks; `node scripts/website-v2-smoke.mjs`: 28 checks, no page errors. New routes checked at 320px; homepage at all eight planned sizes in both themes.
- `node scripts/website-audit.mjs`: 30 page/theme/tab states, zero serious/critical axe violations. Automated checks do not establish full WCAG conformance.
- `node scripts/website-performance.mjs`: Lighthouse 13.6.0, local Chrome, mobile and desktop presets. Both scored 100 in performance/accessibility/best-practices/SEO. Mobile LCP 1066.72ms, TBT 67ms; desktop LCP 288.97ms, TBT 0ms; CLS 0 in both. Single local observations, not field p75 or INP. Raw reports retained.
- `node scripts/licenses.mjs`: 236 packages inventoried, zero missing notices on this Windows installation. Other-platform inventory still needs its own regeneration.

CI now installs bundled Chromium on Linux, generates fresh fixture evidence, runs the three browser suites plus axe, and uploads artifacts. Exact CI conclusion is reported with the PR; local pass is not represented as remote success.

### Preview operation

From the repository root with Node 22/pnpm available: `pnpm --filter @atlas/web dev --port 3001`. Website: http://127.0.0.1:3001. This is a development process, not an installed Windows service; stop its owning terminal with Ctrl+C or stop the specifically verified preview PID. Port 3000 is reserved for the user's other application.

For the production static export and live Go API: build the website and CLI, then run `bin/atlas.exe --repo FIXTURE_DIRECTORY open` (POSIX: `bin/atlas`). It listens at 127.0.0.1:7431 and prints a private token URL. Use that URL for the live dashboard; a disconnected dashboard remains a labeled fixture.

### CI runner correction

The first expanded CI run failed before browser tests because ubuntu-latest resolved to Ubuntu 26.04, unsupported by pinned Playwright 1.58.2. Linux is now pinned to ubuntu-24.04, present in the installed Playwright dependency manifest. No browser assertions were disabled or relaxed. The failed run is retained at https://github.com/DevChiniwala/atlas/actions/runs/45599631679.


## Live inspection dashboard batch (2026-11-25)
Implemented authenticated branches/policy/durable receipt APIs and connected dashboard preflight, policy status, receipt lookup/export, stable receipt selection, recorded sessions and graph evidence queries. Verification jobs survive tab switches/reloads using repository-scoped IDs; missing jobs do not auto-resubmit. Theme controls now synchronize and tolerate unavailable storage.
Passed: API tests uncached, Next static build/typecheck, 8 mocked-API workflow checks, 28 V2 browser checks, 12 local-server smoke checks, 9 accessibility smoke checks. Evidence: docs/evidence/inspection-api-tests.txt and dashboard-inspection-browser.json plus existing smoke JSON reports.
Still partial: remaining nested graph/receipt response validation, receipt deep links, richer conflict rendering and Firefox/WebKit matrix. No public deployment or complete release readiness claimed. See HANDOFF.md for the next ordered tasks.

Follow-up: retry/disconnect and last-refresh controls implemented; disconnect removes the live projection before showing fixture data. Nested ledger rows are validated. Browser checks now include missing-job/server-restart recovery and disconnect (8 checks total). All 10 Go packages and all 29 Node tests passed.


## 2026-11-26 cross-browser inspection completion
Receipt deep links, nested graph/receipt rendering validation, structured conflict diagnostics/contracts/consumers, and retained conflict investigation are implemented. `pnpm --filter @atlas/web build` passed; dashboard-inspection-smoke passed 15 checks each with ATLAS_BROWSER=chromium, firefox and webkit. Website V2 28 checks, live-server 12 checks, accessibility smoke 9 checks and axe 30 states passed. Evidence: dashboard-inspection-{chromium,firefox,webkit}.json. Remote CI/release readiness and additional failure-path coverage remain unverified; see current HANDOFF.md.

2026-11-26 final local result: fresh Docker demo passed (incompatible FAIL; compatible PASS; individual branches PASS; stale branch/policy and repeated landing denied). Evidence: docs/evidence/inspection-release-demo.json. Dashboard workflow: 15 checks per browser across Chromium, Firefox and WebKit, including expired authentication and blocked storage. Implementation checkpoint a3b1b49 is committed and pushed; remote CI remains pending.

Delivery: a3b1b49 pushed to codex/dashboard-redesign / private draft PR #3. Follow-up graph-query failure test passed on all three browsers (15 checks each). The scoped local dashboard workflow is implemented and locally verified. Remote CI must pass before release readiness; no main merge or deployment performed.

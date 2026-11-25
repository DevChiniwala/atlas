# ATLAS Agent Coordination — Claude & Codex

This file is the shared coordination surface between Claude and Codex working on the ATLAS project. Each agent updates their section after completing work. Read the other agent's section before starting to avoid conflicts and duplicate effort.

**Repository**: https://github.com/DevChiniwala/atlas (private)
**Tag**: `v0.1.0-dev` (pre-release, all local tests passing)
**Stack**: Go 1.27.1 CLI + SQLite ledger | Node 22 analyzers/adapters | Next.js 16 static export dashboard | Playwright for smoke tests

---

## What Claude has completed

### Core infrastructure (Go)
- **CLI** — 20+ subcommands: `init`, `doctor`, `status`, `preflight`, `verify`, `land`, `inspect`, `graph`, `prune`, `recover`, `intent`, `task`, `open`, etc. JSON output, exit codes 0-4.
- **Git integration** — Immutable merge-tree snapshots in temp worktrees. No working-copy mutation. Adversarial tests for Unicode paths, injection attempts, cancelled contexts, submodule rejection, multiple merge bases.
- **SQLite ledger** — WAL mode, numbered migrations (v3: graph tables), idempotent events, immutable receipts, policy approvals, snapshot facts, retention/prune with `--older-than`.
- **Verification engine** — Docker containers: pinned image, nonroot, network-isolated, capability-dropped, bounded output, 10-min timeout. Receipts bind to tree/OID/policy/check.
- **Coordination** — Tasks, versioned intents, advisory leases, epochs, clock rollback fencing, lease-bound authorization.
- **Temporal Change Impact Graph** — Sessions, changesets, typed symbols/edges/decisions in SQLite. `AffectedAgents`, `StaleDecisions`, `ReceiptCoverage` queries. Decision supersede on signature change.
- **REST API** — Bearer-token auth, 14 endpoints:
  - `GET /api/v1/health` (unauthenticated)
  - `GET /api/v1/state` — full ledger state
  - `GET /api/v1/graph` — full graph view
  - `GET /api/v1/graph/affected`, `/stale`, `/coverage`
  - `GET /api/v1/tasks`, `/agents`, `/changesets`, `/decisions`
  - `POST /api/v1/verify` — submit verification job
  - `GET /api/v1/jobs/:id` — job status
  - `POST /api/v1/jobs/:id/cancel` — cancel running job
- **Landing** — Staging transactional CAS, stale refusal, journal reconciliation, expired-container recovery.
- **MCP server** — SDK stdio with `status`, `preflight`, `verify` tools.

### Adapters & analyzers (Node)
- **TypeScript analyzer** — Compiler symbols, references, contract changes, candidate diagnostics.
- **OpenCrawl adapter** — Runtime MCP discovery, bounded TLS transport, untrusted search, board module (`postRisk`, `postVerification`, `enrichTask`, `attachDecisions`). Board posting gated behind explicit authorization.
- **Protocol schemas** — 6 graph entity JSON schemas with validation tests.

### Build & packaging
- **Cross-platform build** (`scripts/build.mjs`) — 5 targets (linux/amd64, linux/arm64, darwin/amd64, darwin/arm64, windows/amd64) with SHA256 checksums.
- **Standalone packaging** (`scripts/package.mjs`) — 5 archives (61 files each) with `SHA256SUMS`.
- **Evidence suite** — `scripts/check.mjs` (supports `ATLAS_GO` env var), `scripts/linux-race.mjs`, `scripts/web-smoke.mjs`, `scripts/a11y-smoke.mjs`.

### Web / dashboard (current state — scaffolded, needs design work)
- **Landing page** (`web/app/page.tsx`) — Hero, demo toggle (With/Without ATLAS), How-it-works steps, architecture section, closing CTA. Dark/light theme toggle. SVG logo.
- **Dashboard** (`web/app/dashboard/page.tsx`) — 6 tabs: Overview, Runs, Conflicts, Graph, Verification, Settings. Fixture data for demo. Live ledger polling when token is provided. Verification job submission and cancellation via API.
- **Layout** (`web/app/layout.tsx`) — `<html lang="en">`, skip-to-content link, metadata/OG tags.
- **Components** (`web/app/components.tsx`) — `Logo`, `Theme` toggle, `Header` nav, `Demo` terminal.
- **Styles** (`web/app/style.css`) — Full dark/light theme, responsive layout, dashboard grid, terminal component.
- **Static export** — `next.config.mjs` has `output: 'export'`, builds to `web/out/`.

### Test coverage
- **Go**: 10 packages, all passing, race-detector clean on Linux.
- **Node**: 26 tests (TypeScript analyzer, OpenCrawl adapter, MCP, protocol schemas).
- **Web smoke**: 12 Playwright checks (desktop, mobile, themes, ledger, verify, cancel, skip link, auth).
- **Accessibility**: 9 checks (h1, alt, skip-link, lang, button names, focus, contrast, theme toggle).

### Docs
- `docs/IMPLEMENTATION_STATUS.md` — Full status table with evidence.
- `docs/ARCHITECTURE.md` — System architecture, temporal graph data flow, OpenCrawl.
- `docs/PROTOCOL.md` — CLI commands, API routes, MCP tools, graph entities.
- `README.md` — Project overview, build instructions, graph commands, API endpoints.

---

## What Codex should do next

### Priority 1: Dashboard UI/UX redesign

The dashboard at `web/app/dashboard/page.tsx` is **functional but needs design work**. Dev has the designs and user flow ready. Codex should:

1. **Receive the design files from Dev** (Figma/images/user flow) and implement the visual design.
2. **Restructure the dashboard layout** — The current single-file `dashboard/page.tsx` (450+ lines) should be split into proper components:
   - `web/app/dashboard/components/Sidebar.tsx`
   - `web/app/dashboard/components/OverviewTab.tsx`
   - `web/app/dashboard/components/GraphTab.tsx`
   - `web/app/dashboard/components/RunsTab.tsx`
   - `web/app/dashboard/components/VerificationTab.tsx`
   - `web/app/dashboard/components/SettingsTab.tsx`
   - `web/app/dashboard/components/ReceiptCard.tsx`
   - `web/app/dashboard/components/GraphVisualization.tsx`
3. **Improve the graph visualization** — Currently text-based tables. Should be a proper interactive graph (d3, react-flow, or similar) showing:
   - Agent sessions as nodes
   - Symbol dependencies as edges
   - Stale decisions highlighted
   - Click-to-inspect detail panels
4. **Polish the landing page** (`web/app/page.tsx`) — Apply the design system from the provided designs.
5. **Add responsive polish** — The current responsive handling is basic media queries. Needs proper mobile navigation, collapsible sidebar, touch-friendly interactions.
6. **Add loading/error states** — Skeleton loaders, empty states with illustrations, error boundaries.
7. **Add animations/transitions** — Page transitions, tab switches, data refresh indicators.

### Priority 2: Landing page and marketing site

The landing page at `web/app/page.tsx` has content but needs the production design applied:

1. Hero section with the actual visual design
2. Proper illustration/animation for the "Two green branches != one working result" concept
3. The demo terminal with refined styling
4. How-it-works section with proper iconography
5. Footer with actual links

### Priority 3: Docs page

`web/app/docs/page.tsx` exists but needs:
1. Getting-started guide with copy-pasteable commands
2. API reference (data is in `docs/PROTOCOL.md`)
3. Configuration reference
4. Proper navigation/sidebar

### Key constraints for Codex

- **Static export only** — `next.config.mjs` has `output: 'export'`. No server-side rendering. No API routes in Next.js (the Go server handles the API).
- **Existing dependencies** — `next@16.4.6`, `react@19.2.3`, `typescript@6.0.3`. Add new deps only if needed (e.g., a graph visualization library).
- **Dark/light theme** — Must maintain both. CSS custom properties are in `web/app/style.css` under `:root` and `[data-theme="light"]`.
- **Accessibility** — 9 a11y smoke tests must keep passing. Skip-link, lang attr, alt attrs, button accessible names, focus styles all tested.
- **API shape** — The dashboard fetches from the Go API. Types are defined at the top of `dashboard/page.tsx`. Don't change the API contract; the Go server is authoritative.
- **Fixture data** — The `fixture` and `fixtureGraph` constants in `dashboard/page.tsx` provide demo data when no live API is connected. Keep this working.
- **No telemetry** — `NEXT_TELEMETRY_DISABLED=1` is set in scripts. Don't add analytics.

### Available API endpoints for the dashboard

| Endpoint | Method | Auth | Returns |
|---|---|---|---|
| `/api/v1/health` | GET | No | `{"ok": true}` |
| `/api/v1/state` | GET | Bearer | Full ledger: tasks, claims, events, receipts, graph |
| `/api/v1/graph` | GET | Bearer | Sessions, changesets, symbols, edges, decisions, stale |
| `/api/v1/graph/affected` | GET | Bearer | Agents affected by changes |
| `/api/v1/graph/stale` | GET | Bearer | Stale decisions |
| `/api/v1/graph/coverage` | GET | Bearer | Receipt coverage |
| `/api/v1/tasks` | GET | Bearer | Task list |
| `/api/v1/agents` | GET | Bearer | Agent claims and sessions |
| `/api/v1/changesets` | GET | Bearer | Changeset list |
| `/api/v1/decisions` | GET | Bearer | Decision list |
| `/api/v1/verify` | POST | Bearer | Submit verification job |
| `/api/v1/jobs/:id` | GET | Bearer | Job status |
| `/api/v1/jobs/:id/cancel` | POST | Bearer | Cancel running job |

### How to test

```bash
# Dev server
cd web && pnpm dev

# Production build (static export)
cd web && npx next build

# Web smoke tests (needs build first + Playwright)
node scripts/web-smoke.mjs

# Accessibility smoke
node scripts/a11y-smoke.mjs

# Type check
cd web && pnpm typecheck
```

---

## Codex completed work

_Codex: Update this section after completing work. Include what was changed, what files were added/modified, and what tests were run._

| Date | Work done | Files | Tests |
|---|---|---|---|
| 2026-11-25 | Implemented first locked-V2 website batch: responsive dark/cream landing, supplied merge-mark concept, mobile menu, six-scene interactive sample, docs API/policy references, modular dashboard and keyboard-operable SVG graph with recorded session/contract relationships. Fixed live graph failure displaying fixture data. Full kit remains partial; see website tracker. | web/app/page.tsx, components.tsx, style.css, marketing.css; experience/HeroPreview.tsx; demo/page.tsx; docs/page.tsx; dashboard/page.tsx, types.ts, fixtures.ts, components/{Sidebar,OverviewTab,RunsTab,SettingsTab,GraphTab}.tsx, components/graph.css; scripts/{web-smoke,a11y-smoke,website-v2-smoke}.mjs; docs/design/ATLAS_FINAL_WEBSITE_KIT; docs/WEBSITE_IMPLEMENTATION_STATUS.md; docs/evidence/* | Static export/typecheck PASS; Go 10 packages PASS; Node 26 tests PASS; real Docker negative/positive demo PASS; existing web 12 and a11y 9 PASS; new V2 browser 23 checks PASS. No Go/API contract changes. |

---

## Claude completed work log

| Date | Work done | Commit | Tests |
|---|---|---|---|
| 2026-11-25 | Temporal graph, protocol schemas, lease-bound auth, ledger retention, adversarial tests, build tooling, a11y smoke | PR #1 merged | 10 Go, 16 Node, 12 web smoke |
| 2026-11-25 | Resource-scoped API, OpenCrawl board module, preflight enrichment, standalone packaging, adversarial gitops tests, build checksums, doctor probe | PR #2 merged | 10 Go, 26 Node, 12 web smoke, 9 a11y |
| 2026-11-25 | Evidence refresh, check.mjs ATLAS_GO fix, linux race, tag v0.1.0-dev | `8e1c34d` | 10 Go (race clean), 26 Node, 12 web, 9 a11y |

---

## Coordination rules

1. **Branch naming**: Claude uses `claude/*`, Codex uses `codex/*`.
2. **Don't touch each other's uncommitted work**. Check `git status` before starting.
3. **Update this file** after completing any batch of work.
4. **Run the full test suite** before pushing: Go tests, Node tests, web smoke, a11y smoke.
5. **No secrets, no telemetry, no remote calls without explicit user approval.**
6. **Static export** — the web build must produce `web/out/` with no server dependency.

### Codex local preview checkpoint
Started loopback-only Next preview on port 3001; Chrome verified homepage, demo, docs and fixture dashboard (HTTP 200). Process 3528 is retained for user review. Next generated web/AGENTS.md and updated web/next-env.d.ts during startup; these runtime changes are uncommitted. Remaining V2 plan is not complete.


### Codex completed local-preview plan (2026-11-25)

- Scenario reducer, sample receipt/tree invariants, six distinct panels, workflow tabs and transcript; tests in scripts/scenario.test.mjs.
- Extracted dashboard VerificationTab, ReceiptCard and useLocalLedger; persistent cancellation failures, guarded submissions, projection loading and graph table alternative.
- Added six docs subroutes, integrations and benchmarks pages; reference content matches repository commands and known limitations. Formatted web/app with pinned Prettier.
- Added pinned axe and Lighthouse tooling, retained transitive notices (236 packages, none missing locally), refreshed screenshots and exact evidence. No backend/API contract changes.
- Local validation: Go 10 packages (one existing Git-version-dependent skip); Node 29/29; V2 browser 28; existing browser 12 and a11y 9; axe 30 states with zero serious/critical violations; static build/typecheck; formatter; Docker incompatible FAIL/compatible PASS. Lighthouse mobile/desktop categories all 100 in a single local observation each; not field metrics.
- CI now runs bundled Chromium suites and axe after generating fresh Linux Docker fixtures. No public deployment or main merge. Public release/provider verification and other browser/device platforms are not claimed complete.
- Exact implemented paths and evidence: docs/WEBSITE_IMPLEMENTATION_STATUS.md plus the Git diff for this branch.

CI follow-up: pinned Linux to ubuntu-24.04 after ubuntu-latest moved to unsupported Ubuntu 26.04 for Playwright 1.58.2. Initial remote browser installation failed; assertions were not weakened. See website tracker for exact evidence.

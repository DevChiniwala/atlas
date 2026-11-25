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

## Partial and unverified

- This is a tested implementation batch, **not completion of the full V2 kit or release contract**.
- Remaining design work: exact typography/spacing refinement, richer panel-specific demo content and workflow stage interactions, dedicated integration/benchmark/docs subroutes, complete receipt and verification component extraction.
- Native SVG uses fixed grid placement and scroll/zoom rather than force-directed layout or drag/pan. Large-graph interaction budgets and screen-reader graph traversal need additional evaluation.
- Demo pass state is illustrative; it has no genuine receipt hash. The browser cannot authorize integration.
- Full axe/Lighthouse audits, screenshot baselines, WebKit/Firefox and physical-device testing remain unverified. Local Chrome checks do not substitute for these.
- No public deployment or main-branch merge performed. Private-source access is still required to clone the repository.

## Reference audit

On 2026-11-25 the public [Memorable](https://www.memorable.sh/) and [gitta](https://gitta.io/) pages were accessible for text-level reference inspection. Progressive mechanism explanations and inspectable concrete examples informed structure; no artwork/code or comparative claims were copied. [Luminary](https://meetluminary.ai/) and [OpenCrawl](https://getopencrawl.com/) could not be retrieved with the browsing tool; their animation and visual behavior were not independently verified. The supplied audit is retained verbatim as user-provided design context.

Next batch: finish remaining dashboard extraction and panel-specific demo views, then dedicated static documentation/integration routes and comprehensive accessibility review.

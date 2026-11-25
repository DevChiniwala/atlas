# ATLAS — FINAL WEBSITE EXPERIENCE MASTER PROMPT (V2)

**Use this file as the source of truth for the ATLAS public website and its interactive demo.**
**Design status:** Screenshot-locked design, implementation not yet asserted complete.
**Audience:** Claude Code, OpenAI Codex, product frontend and motion engineers.
**Reference image:** `assets/atlas-selected-landing.png` — the approved dark/cream/lime website concept, headed “Run parallel coding agents without breaking main.”
**Logo image:** `assets/atlas-logo-reference.png` — the approved lowercase `atlas` wordmark and black/white/lime ribbon mark.
**Project:** ATLAS — AI Agent Infrastructure / Agent Transaction Layer.
**Revision:** November 25, 2026.

---

## 00. ROLE AND EXECUTION CONTRACT

You are the founding staff frontend engineer, product designer, motion designer, visual QA lead, accessibility engineer and technical copywriter for ATLAS.

You must **implement a real, polished, responsive, performant website**, not just a Figma-like static mockup. Inspect the existing repository first, follow existing project conventions, read `AGENTS.md`, `CLAUDE.md`, any existing ATLAS master spec, `package.json`, app routes, existing components, actual CLI help and available API contracts. Do not remove existing user work or overwrite another agent's changes. Make incremental changes with tests and checkpointable commits when authorized. Preserve licenses and attribution for reused code.

**There is a non-negotiable visual direction.** Use `assets/atlas-selected-landing.png` as your page composition reference and `assets/atlas-logo-reference.png` as your brand reference. Do not reinterpret the site as all-light, all-dark, cyberpunk, purple, holographic, or a generic dashboard template. Preserve exact narrative order and black/cream/lime contrast; improve spacing, clarity, fidelity and behavior without changing the core art direction. Do not simply insert a huge PNG of the page. All product UI and navigation must be implemented as real responsive components.

Deliver functioning pages, interactive demos, effects, animations, semantic markup, keyboard and mobile experience, automated tests, and clean production builds. When a backend feature is unfinished, use a deterministic explicitly labeled **Interactive example** powered by typed local fixtures. Do NOT pretend that browser demo controls change production branches. Do NOT fabricate benchmarks, installs, customer counts, GitHub stars, security compliance, or integrations. Product claims must be vetted against the current repo; planned functions must say “Planned” or “Preview”. No meaningless or dead controls.

Before you implement, write a short inventory of: existing routes, tech stack, real CLI commands, brand assets, backend capabilities and what is missing. Then start the first unblocked implementation slice. Do not stop at a plan. Save reality-based progress in `docs/WEBSITE_IMPLEMENTATION_STATUS.md`. If no browser is available, run all checks you can and honestly mark visual inspection pending. Never claim a visual, API or test check that was not performed.

**Product in one sentence:** ATLAS coordinates work across parallel coding agents, identifies code-change incompatibilities, and verifies the combined result before it can land through the ATLAS-controlled path.

**Primary H1, locked:** `Run parallel coding agents without breaking main.`

**Supporting phrase:** `Parallel agents. One verified result.`

**Caveat:** ATLAS reduces risk; it does not mathematically guarantee that every merge is bug-free or block direct pushes unless repository branch protection is configured.

---

## 01. REFERENCE RESEARCH — LEARN PATTERNS, NEVER CLONE

The source pages were checked on Nov 25, 2026 for their actual visible structure and affordances. Their exact scroll physics, internal implementation and frame-perfect timing were **not** observed; timings later in this prompt are original proposed ATLAS timings.

### Memorable — https://www.memorable.sh/
Verified site elements: launch-film invitation; four-layer memory explanation (Traces, Workflow Synthesis, Graph Assembly, Retrieval); selectable harness/CLI examples; terminal setup; step-by-step onboarding; agent use cases. **Borrow the UX principles**: film-like progression, transitions between conceptual layers, code examples that convey real operations, visible user control over animation. **Do not borrow** their wording, graphics, brand or proprietary source.

### Luminary — https://meetluminary.ai/
Verified site elements: oversized editorial storytelling, bold problem framing, mission scenarios, “Watch it learn / lead / win” visual scenes, and an Observe → Understand → Decide → Execute → Verify technical framework. **Borrow the UX principles**: page feels like a guided narrative, oversized typography that alternates with quiet space, visuals tied to claims, sequential proof. **Do not clone** its screenshots, copywriting or structure verbatim.

### OpenCrawl — https://getopencrawl.com/
Verified site elements: direct value proposition, agent ecosystem, before/after contextual agent example, shared history and board explanation, benchmarks with methodology, CLI/onboarding CTAs. **Borrow the UX principles**: a detailed real-world scenario tells the story, show source evidence and actionable agent actions, minimize abstraction and maintain clear conversion. OpenCrawl is an optional ATLAS integration, not an ATLAS-owned subsystem or implied formal partner.

### gitta — https://gitta.io/
Nearby market reference: a competitor in agent coordination and combined-code validation. Use it to understand category expectations and factual differentiation. **Do not imitate** distinctive branded wording or make false claims that ATLAS uniquely invented features already in existing products.

**ATLAS-exclusive design motif:** two separated working lines converge through a narrow lime verification gate to one clean verified path. Repeat this subtly in the hero dashboard graph, step-line animation, section separators, terminal receipt and final CTA. This should communicate function rather than decoration.

---

## 02. THE ART DIRECTION — IMAGE-LOCKED

The approved screenshot is **mostly charcoal/near-black with deliberately placed warm off-white sections**. It is not a white site and not a solid-black one. Approximate visual ratio on a full-page screenshot: 70–75% dark, 25–30% light (adjust by content and viewport). Do not implement continuous pitch-black sections with no visual rhythm. Large headline, confident lower-case logo, breathing room, understated cards, very limited lime glows.

### Color tokens (initial reference approximations)

```css
:root {
  --atlas-black: #0B0F0E;
  --atlas-ink: #111614;
  --atlas-dark-surface: #171D1A;
  --atlas-dark-elevated: #202722;
  --atlas-off-white: #F3F0EA;
  --atlas-paper: #FAF8F3;
  --atlas-line-on-dark: rgba(255,255,255,.13);
  --atlas-line-on-light: rgba(17,22,20,.12);
  --atlas-lime: #CBF833;
  --atlas-lime-active: #B9EE18;
  --atlas-dark-text: #F7F8F5;
  --atlas-light-text: #101514;
  --atlas-secondary-dark: #A8B4AA;
  --atlas-secondary-light: #545D56;
  --atlas-warning: #F6AA50;  /* statuses ONLY */
  --atlas-danger: #E67D6A;   /* statuses ONLY */
}
```

Treat colors as tokens to fine-tune visually against the approved raster. The lime is yellow-green, **not** teal, forest green, electric blue, gradient rainbow, or purple. Use solid lime for essential action states and animated dependency edges; lime bloom/glow only behind the hero UI, occasional CTA edge and tiny status accents. Pure neon body text on ivory is not accessible; use dark text on light, lime on dark or lime as non-text decoration.

### Typography
- Hero: very heavy modern geometric sans, compact line height, deliberate line breaks. Aim for a Manrope-like or Satoshi-like feel using a correctly licensed font. Do not imply font files are included unless present.
- Brand wordmark: faithfully reproduce approved **lowercase atlas** visual character; do not change to uppercase, tech-stencil or serif. Use the supplied mark as authoritative visual reference and a real vector asset when legally/technically available.
- Headings: `font-weight: 700–800`; paragraph: `400–500`; mono (e.g. IBM Plex Mono) for CLI and commit IDs.
- Avoid tiny 10px body copy in the live implementation. Screenshot was a compressed concept; actual UI must read well at common display sizes.

### Spacing, grid, breakpoints
- Max content width ~1260–1320 px. Desktop 12-column grid with fluid gutters 24–52px.
- Hero on 1280+ screens: text 43%, interactive app 57%, with dashboard panel taking visual priority.
- Editorial sections 88–132px vertical spacing desktop; 64–96px tablet; 48–72px phone.
- Cards use quiet 1px borders, radius 16–22px; controls radius 10–14px. Shadows minimal except floating hero dashboard.
- Breakpoints: ~375/390 phone, 768 tablet, 1024 laptop, 1440+ desktop, 1920 wide. Implement fluid CSS; do not optimize to a single screenshot size.
- Use one consistent icon system (Lucide is fine) and original illustration graphics. Product integrations must be represented accurately; no fake official partnership endorsements.

---

## 03. PAGE MAP AND FINAL COPY (PRESERVE IMAGE ORDER)

In exact order on `/`:

1. Sticky transparent-then-solid header: logo left; Product dropdown; How it works; Integrations; Pricing (ONLY if real; otherwise replace with Benchmarks/Methodology); Docs; GitHub; lime main CTA.
2. Dark split hero: eyebrow `AI AGENT INFRASTRUCTURE`; big locked H1; supporting explanation; two CTAs; working dashboard mockup; subtle lime light ribbon.
3. Dark logo / harness strip: Claude Code / Codex / others as truly supported, partial or planned; no false claimed integration.
4. Cream `THE PROBLEM` editorial row: big left headline, right compact four problem explanations: duplicated work, stale context, semantic conflict, clean merges that break code.
5. Dark `HOW ATLAS WORKS` section with sweeping lime background highlight; headline and Detect → Coordinate → Verify → Land stage cards.
6. Dark `THE ATLAS PLATFORM` capability section with six compact but meaningful cards arranged against large section title.
7. Dark `DEVELOPER EXPERIENCE` section: explanatory copy plus interactive terminal with real or clearly illustrated commands.
8. Cream `BENCHMARKS / METHODOLOGY` section: avoid the image's speculative numeric metrics; use true measurements or transparent upcoming benchmark cards and graph if none exist yet.
9. Dark-lime final CTA (mostly dark, restrained glow; not a giant acid-lime rectangle): `Scale your engineering with AI agents.` and two functional actions.
10. Footer with approved logo, agent infrastructure descriptor, genuine links.

**Do not replace this with a generic 12-section SaaS page.** The interactive product story may be implemented as an expansion inside #5 or as its own interlude between #5 and #6, provided the screenshot's visual rhythm remains recognizable.

### Hero exact direction
H1 line breaks to match selected screenshot on desktop:
`Run parallel` / `coding agents` / `without breaking` / `main.` (lime highlight on `main.` only).

Description: `ATLAS coordinates parallel coding agents, detects risky dependencies, verifies their combined code, and keeps unverified changes out of its controlled landing flow.` Adapt tense only to what is actually shipped.

Left CTAs: primary `Try demo` until a real installer exists; then `Install CLI`; secondary `Read docs`. Do NOT use unverified curl install commands. The logo and hero controls should remain clear even without animation.

Hero right visual: **a real component tree**, with shell/sidebar/agent list/graph/conflict notice/verification/merge readiness. UI must not appear to be a static screenshot. Preserve the screenshot's 3/5 width, corner treatments, subtle tilted/floating physicality, and lime rim light. Keep text crisp and accessible in flat DOM; avoid actual heavy 3D scene.

---

## 04. THE PRODUCT EXPERIENCE: MAKE THE HERO DASHBOARD REAL

Build a `HeroDemoDashboard` with deterministic data, *visibly labeled `Interactive example`*, and working controls:

- Header: Atlas wordmark, repo dropdown (`demo-app`, one allowed fixture), branch indicator, `3 agents observed` badge (sample only).
- Sidebar: `Agents`, `Graph`, `Conflicts`, `Verify`, `Merge`, `Activity`. Each button changes the panel or opens an accessible drawer; keyboard support and active state required.
- Agents list: Claude Code and Codex as principal agents; optional third sample for UI composition. Agent statuses must be coherent with demo state and not always say Running.
- `Dependency graph`: nodes such as `AuthResponse`, `Backend API`, `Mobile client`, `Integration test`, with edges carrying type (`imports`, `consumes`, `changes`, `tests`). Clicking a node opens evidence, affected symbols and linked agent changes.
- Conflict banner: shows `Potential incompatibility` with distinct statuses `suspected`, `detected`, `verified failing`, `resolved`; opens a side-by-side diff and contract relation.
- Verification row: one of `Not run`, `Running`, `Failed`, `Passed`; show exact simulated steps and example SHA metadata. A green tick only after sample verification passes.
- Landing box: `Blocked` until verification passes; after passing show **`Eligible to land`** (NOT `landed to main`). An explicit CTA opens demo verification details; cannot merge a real repository from this mockup.
- Activity: time-ordered typed events with human-readable timestamps and a copyable receipt object.

The demo state must have one source of truth. Do not animate independent status labels that contradict each other. All panels must reflect the same step/scenario. Keep demo data bundled, static and deterministic; no random dynamic success numbers.

---

## 05. FLAGSHIP INTERACTIVE SCENARIO — THE ACTUAL CONVERSION ENGINE

**Title:** `Two passing agents. One failing integration.`

### Backing fixture
Create or adapt a small real TypeScript example (or use repo's existing tested fixture):
- A backend `AuthResponse` interface initially exports `userId`.
- Agent A in branch/worktree A renames the exported contract to `subjectId` and updates its own tests.
- Agent B in branch/worktree B adds a consumer that reads `userId` from the original contract, in another file.
- Each branch has a passing isolated fixture test/build. Combined source produces a clean textual Git merge but fails the integrated TypeScript compiler check or a typed contract test.
- A repair change updates the consumer, then the combined check passes.

**Only display passing/failing statuses that the checked-in fixture actually reproduces.** If the runnable fixture is absent, mark visual demo as an illustrative sequence, not real measurements or an actual executed build.

### Six explicit scene states
1. **Start:** repo base SHA, 2 independent agents, two worktrees, no detected conflict; user sees tasks split into parallel lanes.
2. **Independent work:** separate code panels show two changes; each branch reports isolated `PASS` from fixture (with method and evidence label).
3. **Preflight risk:** graph edge from changed `AuthResponse` to consumer lights amber; affected symbol and source file show evidence, warning—not guaranteed proof of a bug.
4. **Combined verification:** both changes are combined in ephemeral sandbox; Git merge clean; TypeScript integration test fails. Mark status `Verified failing`, `Landing blocked`.
5. **Coordinated repair:** show what must change (consumer `userId` → `subjectId`) and why; don't claim an autonomous repair capability if backend lacks it.
6. **Reverify:** merged code passes available checks; verified receipt displays checked tree SHA, commands, exit codes and result. Change status to `Eligible to land`, not automatically merged.

### Controls that MUST work
- `Play / Pause`, `Next`, `Back`, `Replay`, progress chapters, keyboard left/right when focused, `Without ATLAS / With ATLAS` comparison, `View diff`, `Inspect affected symbol`, `View verification`, copy evidence, and `Open full demo`.
- User interaction pauses autoplay; autoplay never steals focus. Local deterministic step state, easy URL sharing via `?scene=4`; optionally scenario tabs for API rename / migration / safe independent changes.
- Animate only on transitions. No fake progress spinner that implies tests are executing when playback is just a preset.
- Text transcript / accessible table alternative to node graph, with exact semantic information and a nonanimated view.
- Example label persisted: `Sample scenario · No live repository actions`.
- Optional actual backend mode only after a genuine API contract exists, with approval and secure authentication.

### Narrative choreography
In scene 1, split one lime guide path into two thin agent paths. In scene 2, commits advance separately. In scene 3, changed contract edge moves to amber and a small evidence panel opens. In scene 4, paths converge into the verification gate, which becomes red/amber and stops. In scene 5, consumer change is revised. In scene 6, gate turns lime and one result path continues. This physical metaphor creates the site identity.

---

## 06. MOTION SYSTEM — PRECISE BEHAVIOR & TOKENS

Use CSS transitions for tiny affordances, Motion (or framework-native equivalent already installed) for entrance and layout state changes, and SVG path strokes for the path-merging narrative. Prefer transforms/opacity; avoid layout thrash, endless expensive filters or WebGL unless justified. `IntersectionObserver` or Motion in-view API for viewport reveals, cleanup all observers/listeners. Never animate chart nodes using random timeouts not tied to state.

| Piece | Animation | Time | Easing / behavior |
| --- | --- | --- | --- |
| First paint | reveal navbar opacity/4px y | 320–420ms | ease-out, no blocking splash |
| Hero eyebrow | 10px y + fade | 420ms | 80ms after nav |
| H1 lines | 16px y + fade, 90ms stagger | 600–720ms each | cubic-bezier(.22,1,.36,1) |
| Hero copy/CTAs | fade + 12px y | 430–550ms | after first H1 line |
| Hero product card | scale .975→1, translateY 24→0, fade | 700–850ms | soft spring, restrained |
| Hero card idle | slow float 0→-4→0px | 8–11s | disabled on reduced motion and touch |
| Background lime ribbon | shape/path drift 8–16px | 14–20s | near-invisible ease-in-out loop |
| Static section headings | fade + translateY(14px) | 420–620ms | in view 15% |
| Cards grouped | stagger 50–85ms/item | 400–500ms | in view, once |
| Card hover | translateY(-3px), border/shadow | 160–210ms | quick ease-out |
| Button hover | 1–2px translate, subtle highlight | 130–180ms | no dramatic glow |
| Button press | scale(.985) | 90–130ms | touch feedback |
| Product stage transition | graph edge dash/path reveal + content crossfade | 380–650ms | event-driven |
| Conflict detection | edge amber reveal + small banner slide | 260–420ms | no frightening flashing |
| Verification pass | steps progress sequentially to lime | 450–650ms | from demo state, never fake backend result |
| Modal / side drawer | fade overlay 180ms + slide 240ms | 220–290ms | focus trap |
| Terminal selection | content transition opacity | 180–240ms | never scramble text |
| Mobile nav drawer | x slide + backdrop | 220–300ms | Escape/outside click |
| Footer CTA line | once-only flow animation | 1–1.5s | when visible, optional |

### Scroll
- No global scroll-jacking, hijacked wheel events, scroll-locking cinematics, or compulsory long-loading intro.
- Use `scroll-margin-top` for sticky nav anchor targets.
- Staged product scenario may optionally use **one** desktop pinned panel spanning ~2–3 viewport heights, but controls remain manually available and pinning must be disabled on smaller viewports or reduced-motion mode. The page still reads correctly if JS/IntersectionObserver does not trigger.
- Navigation and CTA shouldn't move unpredictably as scroll animation runs.

### Glows and ambient effects
- Hero: one thin lime wave from left under the dashboard and one soft 20–40px blurred bloom behind panel, subdued opacity. Dark background must stay predominantly black.
- `How it works`: one restrained arc visible behind stage cards, never covering text.
- Final CTA: subtle left-to-right green light bloom at edges, triggered once; no neon outline around every card.
- Never add random particles, sparkles, overly glossy 3D coins, floating feature cards across the viewport, or generic cursor trails.

### Reduced motion / pause
- Respect `prefers-reduced-motion: reduce` immediately on server/hydration and when preference changes; remove parallax, glows movement, autoplay and motion tied to scrolling. Keep state changes obvious using static text/border updates.
- Every autoplay scenario or film has Pause and Replay. Never autoplay audible media. Stop offscreen loop animations using visibility mechanisms.
- All states must be deterministically reachable via controls even with animation disabled.

---

## 07. SECTION-SPECIFIC INTERACTIONS

### Header navigation
Transparent over initial hero, changes to dark translucent surface with hairline border after 16–24px scroll. Logo always links home. Product dropdown has Overview / How it works / Demo / Capabilities; supports keyboard focus, ArrowUp/Down, Escape and focus restore. Mobile drawer is a proper dialog with focus management and clickable backdrop; button toggles actual menu. High-contrast focus rings. On landing page, section links smooth-scroll only when motion is allowed; no dead links.

### Problem section (cream)
Four quiet cards. On hover/focus lift ~2px and reveal concrete one-line example; don't show a meaningless tooltip. Small diagrams can illustrate stale context and merge-clean incompatibility. They must have accessible text. Avoid animation in the middle of prose.

### Detect → Coordinate → Verify → Land
Stage index state and keyboard navigable tablist; the selected stage changes 1) explanatory copy 2) a small code/graph screenshot replacement rendered as real UI 3) progress line. Click and tap trigger same behavior; hover only provides affordance, not sole access. Step 4 opens verification receipt details if passed. Do not imply every possible conflict can be detected.

### Features
Feature cards should each open either a dedicated docs route, an expandable details panel, or a real demo state. Never use hover glow as the only action. Include statuses `Available`, `Preview`, `Planned` tied to repo truth. Special features:
1. Semantic dependency / cross-file conflicts
2. Safe Git worktree orchestration
3. Combined verification & tested-tree receipts
4. Temporal evidence / prior decision links
5. Event/audit trail
6. Optional OpenCrawl adapter

### Developer terminal
Build `TerminalDemo` with tabs for `Initialize`, `Inspect`, `Verify`, `Land` **only if commands actually exist**; otherwise replace with actual repo CLI commands or explicitly state `Illustrative CLI`. Real copy button with accessible copied-feedback. Scrollable output on phone, no content clipping; use monospace. On tab select, animate line reveals only when not in reduced motion. Pause/skip typing available. No bogus one-line install command. Never make sample terminal appear to be a real terminal attached to the visitor's computer.

### Benchmarks
This concept screenshot shows numbers (`2.9x`, `73%`, `99.6%`, `64%`) which have **no verified backing**. Remove them until benchmark scripts and raw data exist. Alternative: `What we measure` cards, 4 explicit evaluation dimensions (clean integration rate; conflict precision/recall; verification overhead; cost per accepted change), links to methodology and reproducible fixtures. If results become real, render exact data provenance, sample size, environment, date and constraints.

### Final CTA
Primary `Try interactive demo` until release installation is verified; secondary `Read docs`. Download/Install only if real link and documented checksum/installation path exist. No fake signups or “Book a demo” that goes nowhere. Add subtle flow-line motif across dark section edge, no bright full-width green fill.

---

## 08. PAGES AND ROUTES (NON-PLACEHOLDER)

- `/` — approved homepage implemented from real components.
- `/demo` — dedicated fully interactive fixture-backed demonstration, with permalinkable scenario state.
- `/how-it-works` — clear technical tour if not served as homepage section; no duplicated clutter.
- `/docs` + `/docs/getting-started`, `/docs/concepts`, `/docs/cli`, `/docs/integrations/opencrawl`, `/docs/security` — accurate docs grounded in current CLI APIs and future-status labels.
- `/integrations` — genuine compatibility with availability states, setup instructions where real.
- `/benchmarks` — transparent methodology and only actual measured results, link to reproduction scripts if available.
- `/privacy`, `/terms` only when a meaningful reviewed policy exists; do not fabricate legal commitments. Plain-language data practices in docs meanwhile.
- `/app` — only if genuine backed dashboard exists. Otherwise `Preview dashboard` within `/demo`; do not add a pretend logged-in app.
- `not-found` and error boundaries with clear recovery links.

Pricing menu should not appear if pricing isn't decided; replace with `Benchmarks`. GitHub button must use actual verified repository URL, not a guessed name. External docs links must not dead-end.

---

## 09. DATA AND COMPONENT ARCHITECTURE

Prefer the repository's current web stack. If creating from scratch, use **Next.js App Router + React + TypeScript + Tailwind CSS**, Motion for supported interactions, `lucide-react` icons, SVG or React Flow only where node interactions justify it, MDX for docs if appropriate. Avoid excessive third-party UI kits that make the site look template-generated. Use server components for content and small client islands for interactive pieces.

Example structure (adapt to actual repo):

```text
apps/web/
  app/
    page.tsx
    demo/page.tsx
    docs/...
    integrations/page.tsx
    benchmarks/page.tsx
    layout.tsx
    not-found.tsx
  components/
    site-header.tsx
    atlas-logo.tsx
    hero-section.tsx
    hero-demo-dashboard.tsx
    agent-status-list.tsx
    dependency-graph.tsx
    conflict-diff-drawer.tsx
    verification-receipt.tsx
    story-controller.tsx
    workflow-stepper.tsx
    terminal-demo.tsx
    feature-grid.tsx
    metrics-methodology.tsx
    footer.tsx
  lib/
    design-tokens.ts
    demo-scenarios.ts
    demo-reducer.ts
    capabilities.ts
    cli-commands.ts
    routes.ts
    api-contracts.ts
  styles/
    globals.css
  tests/
    demo.spec.ts
    nav.spec.ts
    accessibility.spec.ts
    responsive.spec.ts
    screenshot.spec.ts
public/
  brand/ (approved authorized logo derivatives)
  illustrations/ (original)
```

### Typed demo model

```ts
type DemoPhase =
  | 'base'
  | 'isolated-work'
  | 'preflight-risk'
  | 'integration-failed'
  | 'repair-proposed'
  | 'reverified';

type VerificationStatus = 'not-run' | 'running' | 'failed' | 'passed';
type ConflictStatus = 'none' | 'suspected' | 'detected' | 'verified-failing' | 'resolved';

interface DemoScenario {
  id: string;
  title: string;
  baseSha: string;
  branches: { agentId: string; branch: string; headSha: string }[];
  scenes: Array<{
    phase: DemoPhase;
    title: string;
    events: Array<{ type: string; summary: string; at: string }>;
    conflict: ConflictStatus;
    verification: VerificationStatus;
    codeEvidence: Array<{ file: string; from: string; to: string; symbol: string }>;
    landingEligible: boolean;
  }>;
}
```

No fake `setTimeout` loops connected to visual states outside the central scenario controller. Add schema validation to data sources; use one reducer or state machine to guarantee consistency; memoize graph rendering; maintain stable DOM IDs for accessibility. `landingEligible` can be true only when `verification==='passed'` and receipt matches current combined tree SHA. A completed animated bar is NOT evidence of a passing test.

### Backend boundary
Build a typed `AtlasRuntimeAdapter` for eventual real events, `AtlasOpenCrawlAdapter` for optional history/evidence references, and `DemoFixtureAdapter` for offline preview. Default the marketing demo to fixtures. Only fetch real data after explicit connection and authentication. Session data and source code must never be silently sent to third-party services; no credential handling in marketing page. Do not label product features as live if adapter isn't implemented.

---

## 10. UX FLOWS AND INTERACTION CONTRACTS

### First visit
Visitor understands the promise within 5 seconds; has two clear next actions (`Try demo`, `Read docs`). Hero shows sample coordination immediately as static readable content before hydration; reveal enhances instead of blocking content.

### View example
Click `Try demo` -> `/demo` at first step; user's first click reveals story context, no login; stepping shows two passing agent branches, semantic risk, combined verification fail, proposed repair, and eligible result. Every state has evidence, transcript, and source explanation. After last step show `Replay`, `Read the architecture`, and `Try getting started` (only real setup).

### Inspect conflict
Click `Inspect conflict` -> drawer with source file, changed symbol, affected consumer, branch SHAs, reason and verification status. Drawer traps focus, Escape closes, focus returns to trigger. `Copy evidence` copies a portable text/JSON summary with no secrets.

### Explore capability
Click workflow card -> updates graph to matching stage and scrolls minimally only if helpful. Clicking OpenCrawl feature -> docs page explaining optional integration, no claim of guaranteed freshness or partner endorsement.

### Installation
If verified package exists, install CTA -> docs install page with OS-aware instructions, current release version, checksum or package manager details as available, copyable commands and troubleshooting. If not, CTA defaults to `Try demo`, with honest project status.

### Failure/empty states
Define pleasant states for zero agents, missing demo fixture, failed graph load, command not available, OpenCrawl disconnected, verification pending and stale receipt. Never substitute a green `Ready to land` message when data is missing.

---

## 11. RESPONSIVE EXPERIENCE — DESIGN IT, DON'T JUST SHRINK IT

### ≥ 1440 desktop
Hero two columns; large live dashboard, readable 13–15px internal dashboard text, ~64–84px H1. Feature grid 3x2. Workflow 4 cards horizontal. Full dependency graph. Gentle hover/tilt only for mouse.

### 1024–1439 laptop
Hero grid compresses ~44/56; headline 56–72px. Dashboard may omit tertiary sample agent and simplify graph labels but never core conflict/verification evidence. No horizontal overflow.

### 768–1023 tablet
Hero text first, demo app below or 50/50 if legible; problem cards 2x2; workflow may use 2x2 with connectors; nav condensed. Graph remains pinch-free via fit-to-view, explicit pan controls or static diagram with detail panel.

### ≤ 767 phone
Single-column flow. Header logo+menu, single strong CTA. H1 ~40–52px with `main.` lime. Dashboard becomes a phone-native *stacked* agent status panel + graph tab + verification detail, not a scaled-down desktop screenshot. Cards stack, tap targets at least 44x44 CSS pixels. No hover-only functionality; autoplay OFF by default; scroll pinning OFF; moving glow OFF or heavily reduced. CLI block horizontally scrollable with copy button visible. All modals use full-height sheet pattern with accessible close.

### At 320px minimum
No overlapping button text, clipped nav, horizontal body scroll, or unscrollable dialogues. Use overflow only where appropriate for code/tables.

---

## 12. ACCESSIBILITY, TRUST AND PERFORMANCE

**Accessibility**: WCAG 2.2 AA target. Semantic headings and landmarks. Correct `<button>` for actions, `<a>` for navigation. Visible keyboard focus. High-contrast color combinations. Accessible name for all icon-only controls. Graph has textual equivalent; status not color-only; animated status has `aria-live="polite"` without constant noisy announcements. Dialog focus management and Escape. Reduced-motion. Reasonable type sizes and selectable text. Avoid text baked into background images.

**Performance**: Aim for Core Web Vitals good thresholds (LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 at p75 on relevant field data when available); lab budgets set appropriately and documented. Prevent heavy animation bundles from blocking hero text. Keep main hero graphics as DOM/SVG, lazy-load dedicated demo scene and secondary visual effects. Optimize images, avoid huge videos or 3D models as hero dependencies. Animate transform and opacity; avoid permanent `will-change` misuse. Trigger only one instance of global ambient glow.

**Product truth**: Screenshot numbers in proposed benchmark section are hypothetical placeholders and MUST be omitted. Terms `verified merge` mean test-command evidence for a specific integrated tree, not complete correctness. `No conflict detected` is not `proven safe`. Landing requires protected repo controls in real deployments. Never expose user code, tokens or history in a public demo. Use fake/sample commit SHAs with clear `sample` marker; prevent confusion with real hashes.

**Brand/logo usage**: The supplied raster logo is a reference; if outputting SVG, redraw the brand mark faithfully using original vector paths and check silhouette/spacing. Provide light-on-dark, dark-on-light, icon-only and favicon variants. Avoid extracting imperfect anti-aliased pixels as vector paths without human review. Record that vector may need approval. No external font files shipped without verifying permission; never embed unlicensed proprietary fonts.

**Analytics/privacy**: No invasive trackers by default. If analytics is needed, make it privacy-conscious and document scope; demos function without account signup or tracking consent.

---

## 13. SPECIFIC COMPONENT ANIMATION CONTRACTS

### Hero orbit / light ribbon
Implement an elegant SVG curve or pseudo-element glint behind the demo; color only lime, opacity 0.08–0.23 depending on distance. Continuous motion should be almost imperceptible and stop offscreen. Do not place bloom over text. If WebGL is not necessary, don't use it.

### Dashboard stage animation
On initial reveal, stagger top bar → agent list → graph → verification row (80–120ms apart), one time. Only semantic state changes animate afterward. On hover, tiny 1° tilt at desktop pointer if accessible; not required on mobile. `status=running` can use a small breathing dot, NOT blinking full pill. Verification receipt animates in only when sample state actually reaches reverified.

### Dependency graph
SVG edges with accessible labels; smooth step transitions. Nodes reachable by tab order, and selected edge has high-contrast stroke. Color categories: neutral edges gray; risk amber; verified lime; error red with textual status. Never use lime alone to claim successful verification. Graph responds to keyboard and exposes selection state in adjacent details.

### Scroll scenes
Each section appears via y+opacity on entry, only once. No animated font-size resizing that causes layout shift. Do not unnecessarily pin multiple full-page sections. Large `How It Works` can animate a single 4-stage route line as user clicks; scroll is an optional secondary trigger, not only trigger.

### Button interactions
Primary lime action: elevation + small arrow horizontal 2px on hover. On tap scale 0.985; focus ring 2px off-white on dark / black on light. Secondary dark outline button: border becomes brighter on hover. No ripple that obscures text. Copy buttons show success feedback in adjacent text for 1–2s; no promise of success before clipboard confirms.

### Terminal
Each command panel uses explicit fixture data; no random fake terminal logs. Animate line appearance at 60–90ms intervals when active and visible, allow instant reveal for reduced motion. Copy command available without waiting. Keep line lengths sane. Provide Windows/WSL note where real tool supports it.

### Benchmark cards
If no real metrics, show calm methodology cards, not count-up gimmicks; future count-up allowed only with published real values. Graph axes labeled, reduced-motion static alternative.

---

## 14. BRAND SYSTEM AND DELIVERABLE ASSETS

Create a reusable design token sheet and these logo treatments:
- Full wordmark on dark (white/gray form + lime merging segment)
- Full wordmark on ivory (black form + lime segment)
- Icon-only favicon on dark
- Open Graph banner (uses real product identity, no invented accolades)
- Responsive social preview

Logo must be visually close to `assets/atlas-logo-reference.png`, especially black ribbon trails, lime tip and lowercase type. Do not generically substitute an A mountain, shield, planet ring, neural mesh or cube.

Visual QA compare screenshot at desktop: approximate section sizes/order, line breaks, background contrast, logo proportions and CTA positions. Make responsible adaptations for real content, type and accessible touch targets; exact pixel tracing is not required.

---

## 15. FULL QA CHECKLIST AND ACCEPTANCE TESTS

Automated tests at minimum:
1. `pnpm lint`, `pnpm typecheck`, `pnpm test`, production `pnpm build` (adapt scripts to repo) pass.
2. Playwright loads `/`, `/demo`, `/docs`, `/integrations`, `/benchmarks` with no runtime errors, server errors or broken internal links.
3. `Try demo` starts the sample at scene 1; Next/Back/Replay reliably switch states; shareable `?scene=4` opens correct scene; autoplay pause works.
4. Scene 4 explicitly shows clean Git merge + failed combined verification + Landing blocked. Scene 6 explicitly shows verified pass + Eligible to land. `landingEligible` never true on failed or stale receipt.
5. Clicking dependency graph node opens its symbol evidence; diff drawer closes by Escape and focus restores.
6. Header Product dropdown and mobile menu work with keyboard and screen reader semantics.
7. Terminal copy buttons copy exact visible command, show success and error states; no fake install URLs.
8. Reduced motion strips autoplay, parallax, looping bloom and scroll pinning while preserving all content/actions.
9. At widths 320, 375, 390, 768, 1024, 1280, 1440, 1920, no overflow, severe truncation or inaccessible controls; capture screenshots and compare them.
10. Axe accessibility scan with no critical/serious violations; manually inspect contrast and focus order.
11. Verify there's no fabricated benchmark percentage, customer logo, pricing, stars or live dashboard metrics.
12. All demos use fixtures offline with no auth, credit card or network requirement.
13. Browser console clean, no hydration mismatch, no memory leaks in repeated demo transitions.
14. Verify Core Web Vitals / Lighthouse results and record real numbers and test environment, not guesses.

Manual review:
- At ~1280 width, design resembles screenshot immediately; dark hero shows dashboard and first problem section near fold.
- Distinctive Atlas look, not OpenCrawl/Memorable/Luminary clone.
- At mobile, interactions are comprehensible within 20 seconds without hover.
- Motion adds clarity rather than delaying tasks.
- Every CTA does something useful and truthful.
- No flashing, random green mist or text moving during reading.

---

## 16. IMPLEMENTATION SEQUENCE — ALWAYS SHIP WORKING INCREMENTS

**Milestone A: Foundation & visual match** — inspect repo; install or reuse stack; implement tokens, fonts, header/footer, asset variants, hero layout, dark/cream rhythm, all section skeletons as responsive DOM. Verify screenshots 1440/390.

**Milestone B: Functional content** — implement docs, integrations and methodology; remove false benchmark/pricing content; wire nav, anchors, GitHub/CLI links to actual targets; build terminal with accurate examples.

**Milestone C: Hero demo system** — typed fixture state machine, fully working hero dashboard, graph and evidence drawer; accessible mobile equivalent; tests.

**Milestone D: Full scenario** — story scene progression, split worktrees, symbolic contract change, clean merge / failing combined build, repair and SHA-bound receipt; real fixture script validation if repo enables execution. Add demo page and permalinks.

**Milestone E: Motion & refinement** — stagger entrances, one gentle lime ribbon, graph path motion, card microinteractions, reduced-motion parity, layered polish.

**Milestone F: Production QA** — browser screenshot comparisons, accessibility, performance, metadata/OG, 404s, error states, comprehensive Playwright checks, fix issues and document remaining blockers.

Do not wait for access to a private OpenCrawl account or real customers to ship the simulated local demo. The marketing site should be usable without them.

---

## 17. REQUIRED REPORTING AND DELIVERABLES

At the end of each meaningful implementation milestone report:
- What files/routes/components changed.
- What works in browser and what is fixture-only.
- Commands run with real pass/fail summary.
- Screenshot locations and which responsive viewports inspected.
- Accessibility and performance findings with measured results.
- What remains missing or requires human approval; never conceal blocked integrations.
- Current Git branch/status and next unblocked implementation slice.

Produce: running website, source code, reusable theme tokens, responsive component system, demo fixture, active controls, correct docs/routes, tests, screenshot evidence, and updated `docs/WEBSITE_IMPLEMENTATION_STATUS.md`. Prioritize functional quality over screenshot quantity.

**Final design bar:** The site should feel like an actual developer infrastructure company with a world-class interactive demonstration. Not an AI-generated template, not a static mockup, not a clone of competitor websites. The visitor must be able to answer: (1) what goes wrong when agents work in parallel, (2) exactly how ATLAS spots and verifies it, (3) what is shipping today versus planned, and (4) how to try it.

**Now inspect the repository and implement Milestone A. Continue through subsequent unblocked milestones while maintaining truthful tests and status.**

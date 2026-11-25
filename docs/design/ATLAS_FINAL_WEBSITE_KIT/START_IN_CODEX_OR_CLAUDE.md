# Launch instructions for Claude Code or Codex

1. Place the full `ATLAS_FINAL_WEBSITE_KIT/` folder in the ATLAS repository (or copy the master prompt and `assets/` inside the repository). Keep the relative paths unchanged.
2. Read `ATLAS_WEBSITE_MASTER_PROMPT_V2.md` once all the way through. Both images are included under `assets/`.
3. Paste the following into the primary coding agent:

> You are implementing the final ATLAS website. Read `ATLAS_WEBSITE_MASTER_PROMPT_V2.md` in full and inspect both `assets/atlas-selected-landing.png` and `assets/atlas-logo-reference.png`. Treat the selected screenshot as the **locked visual composition**. Do not redesign the page into another concept. Study the current pages of Memorable, Luminary, OpenCrawl and gitta as user-experience references, but create original assets and interactions. Implement a real responsive Next.js/React site, a typed interactive example with correct agent/graph/conflict/verification states, real keyboard/mobile controls, truthful docs and CTA links, accessible motion, and tested performance. Preserve our charcoal + warm-ivory + vivid-lime identity. Do not fabricate product capabilities, installation commands, statistics, customers, results or partner relationships. Inspect the existing repo/CLI first, maintain `docs/WEBSITE_IMPLEMENTATION_STATUS.md`, run browser checks, screenshot desktop/mobile, and keep building beyond scaffolding. Start with the first unblocked milestone and report evidence after each increment.

4. For parallel Claude + Codex development, assign **one writer per module and worktree**, e.g. primary owns `apps/web/app` and `components`, reviewer only inspects/tests or submits a separate PR. Do not edit the same files simultaneously without coordination. The independent reviewer should check accessibility, screenshot fidelity and demo state correctness.

## Reviewer prompt (second agent)

> Act as an independent QA reviewer for ATLAS website. Read `ATLAS_WEBSITE_MASTER_PROMPT_V2.md`, inspect the approved screenshots, compare implemented desktop/mobile screens, then audit all demo states, landing gating, accessibility, dead CTAs, broken routes, invented benchmark numbers, performance and reduced-motion behavior. Run tests and reproduce every failure. Report prioritized fixes with file paths and evidence. Do not overwrite the primary agent's active files. Any corrective patch must be in an isolated worktree and offered for integration.

## Design/non-negotiable summary
- Approved page: dark hero with large dashboard, off-white problem, dark workflow/features/terminal, ivory research section, dark CTA.
- Locked headline: **Run parallel coding agents without breaking main.**
- Brand: lower-case `atlas`, lime ribbon segment.
- Product narrative: two successful isolated branches → cross-file contract risk → combined test fails → blocked landing → repair → verified eligible result.
- Real controls; no invented benchmark percentages; all fake demo data labeled.

# ATLAS coordination handoff

Updated 2026-12-05. This is the current coordination record. Older checkpoints
are preserved verbatim in [the prior handoff](docs/handoffs/2026-12-05-pre-beta2-HANDOFF.md).
Read ATLAS_MASTER_BUILD_PROMPT.md and AGENTS.md before changing implementation.

## Current release and website

- Protected master: a266f90 after normal PR #34 integration. Its tested tree and
  nine successful checks are recorded in docs/evidence/pr34-integration.json.
- PR #35 prepares v0.1.0-beta.2 at09b569683ca8162dcdb8aa91b023c28f105f5a2e.
  Its current-head CI is still running. No beta.2 tag or publication is claimed.
- Published beta.1 remains at dd0e5cdd89164aebbe5439adc984664d5adc9604.
  Its immutable runtime lockfile is affected by the disclosed dependency advisory;
  keep its public security note, original assets, checksums and provenance intact.
- The existing public Site is version4, source4d838556ab6114527b16e8e531d3cb41f20cc954:
  https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site
  Its 97 actual asset hashes, five headers and CSP denial control pass. It still
  links beta.1. Promote only after actual beta.2 downloads/native checks pass.
- Patched source pins cross-spawn7.1.2 and affected minimatch11.x to11.0.10.
  Frozen dependency audit is clear. Details: docs/SECURITY_UPDATE_2026-12-05.md.

## Codex completed work

- Offline Go/Git/TypeScript conflict detection, exact candidate verification,
  receipts, staging CAS, event ledger, temporal graph, claims and recovery are
  implemented and covered by unit/adversarial/real approved-image fixtures.
- Claude metadata hooks and Codex supported-process adapters declare their actual
  capabilities. MCP, OpenCrawl retrieval/board consent and reconciliation have
  offline/mock tests. History cannot authorize integration or bypass receipts.
- Locked V2 static website/dashboard/docs work in both themes and fixture/live
  local modes. Public dashboard discards local credentials and makes no API calls.
  The static delivery Worker preserves hashes and applies per-document CSP;
  no-transform prevents observed edge HTML injection without broadening script CSP.
- Five-target packaging, clean source provenance, preserved dependency notices,
  CycloneDX SBOM generation and GitHub release attestations are implemented.
  Beta.1's five native results remain functional evidence, not security clearance.
- PR #35's first macOS job145481908092 caught a path-alias CLI guard failure.
  A directory junction reproduced it locally (5PASS/1FAIL); canonicalizing both
  paths fixes it without weakening denials. After correction: focused10PASS,
  full138PASS/no skips or failures, web12PASS, a11y9PASS. Exact record:
  docs/evidence/beta2-release-entry-regression.json. Current-head CI is separate.

## Worktrees, ownership and branch rules

All repositories, toolchains, caches and private review records stay on D:.
Use only DevChiniwala for GitHub actions; do not switch global authentication.

- Original master and Claude worktrees retain separate user work. Do not reset,
  clean, rebase, delete or concurrently edit them.
- atlas-security-beta2 / codex/security-beta2 owns PR #35. Keep the b649581
  candidate in ancestry; its local Windows archive proof is source-bound.
- atlas-beta2-release-dec05 is the fresh anonymous release checkout. Build/tag
  only the actual protected master after integration, with clean provenance.
- atlas-beta2-launch-record / codex/beta2-launch-record owns this documentation
  cleanup and subsequent measured publication records. Its prior documents are
  archived intact. Do not push placeholders as completed evidence.
- atlas-site-preview / codex/site-security-headers is a DIFFERENT source repo.
  Preserve .openai/hosting.json project_id appgprj_6b0829817a648191b0ca4966bd0e4e1d,
  the existing public audience, Worker builder and locked V2 design. Copy only
  validated released static output/notices; never the engine or local state.

Use codex/* branches and normal expected-head PR merges. Master requires four
strict Actions-app-bound checks including security; admins are included,
force/deletion disabled, conversations resolved. Approval count is zero; passing
CI is not independent review. Never bypass these controls or push main directly.

## Authorization and external boundaries

The owner authorized public source/packages/docs and the existing Site, normal
protected integrations and the separately versioned security replacement.
Do not ask for these routine approvals again. GitHub security notifications were
configured and the owner explicitly confirmed the inbox is monitored. No dummy
vulnerability report or email address is needed.

Paid model calls, billing changes and global agent configuration remain outside
this approval. Minimal Claude/Codex model-call approval is unanswered; no calls
have run. OpenCrawl has no supplied endpoint. Keep authenticated interoperability
UNVERIFIED; do not turn client auth status or mock success into live proof.
Capture/upload/board posting remain opt-in and consent-bound.

## Validation commands and evidence

Use the pinned Go1.27.4, Node22.23.5 and pnpm10.33.2. On Windows dot-source
D:/OpenSource/Enter-OpenSource.ps1 and select the owned worktree explicitly.

- go test -race ./...; go vet ./...; pnpm test
- pnpm --filter @atlas/web build
- node scripts/web-smoke.mjs; node scripts/a11y-smoke.mjs
- node scripts/publication-smoke.mjs; node scripts/website-v2-smoke.mjs
- node scripts/hosted-smoke.mjs --require-headers
- node scripts/hosted-integrity-smoke.mjs

The first two browser scripts need an approved demo evidence file via
ATLAS_DEMO_EVIDENCE. Do not substitute an unapproved static-only policy. CI's Linux
job separately executes bounded-container checks. Native static package tests
are not Docker or real-provider proof. Record exact source, time, test counts,
failures/skips, asset digests and scope in docs/evidence. Keep raw private logs,
credentials and synthetic browser-token strings out of public records.

## Next action

Finish all nine PR #35 checks and normal integration, then build/tag/publish
beta.2 from its exact clean master. Independently verify all eight actual assets,
provenance and SBOM; dispatch five matching native-package jobs with the actual
tag/source pair. Only then promote the existing Site's download links and repeat
actual header/integrity/browser checks. Update this record and the implementation
status with measured results. Optional provider/OpenCrawl trials remain separate.
This beta is not a production certification or a real-agent productivity claim.

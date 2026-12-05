# ATLAS coordination handoff

Updated 2026-12-05. This is the current coordination record. Older checkpoints
are preserved verbatim in [the prior handoff](docs/handoffs/2026-12-05-pre-beta2-HANDOFF.md).
Read ATLAS_MASTER_BUILD_PROMPT.md and AGENTS.md before changing implementation.

## Current release and website

- Released source: 89dda6996e6107e34f4e992b48f5677302b00d30 after normal PR #35
  integration. Its tree 9acd83d3 matches tested head 09b5696. All nine checks passed,
  including full Linux Docker/browser checks; docs/evidence/pr35-integration.json
  retains the exact jobs/parents. New annotated beta.2 tag 1f896712 points to that
  source. Release workflow 47467657185 passed all four checks and publisher.
  Beta.2 release 469970584 published at 2026-12-05T03:00:11Z. All eight actual
  anonymous downloads, checksums and exact-source attestations pass; its actual
  238-component SBOM validates against CycloneDX 1.6. See beta2-release-* evidence.
  Native run 47471038060 passes ALL FIVE targets,15 checks each. Downloaded five
  result artifacts match digests, source/script identities and job timing;
  beta2-native-published-five.json retains exact evidence and static/mock limits.
- Published beta.1 remains at dd0e5cdd89164aebbe5439adc984664d5adc9604.
  Its immutable runtime lockfile is affected by the disclosed dependency advisory;
  keep its public security note, original assets, checksums and provenance intact.
- The existing public Site is version5, source d7b0080d47d17f2947a11e84612175bcced40872:
  https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site
  Deployment appgdep_6b13a110cbcc819189b8187eb50eb69e returned terminal succeeded
  at 2026-12-05T05:29:00Z. Actual anonymous QA passes all 97 byte hashes/five headers,
  HTTP controls,12 routes, both themes/mobile, five beta.2 downloads and all six
  fixture dashboard tabs. Normal CSP/page errors and API requests are zero; an
  intentionally injected unapproved script is blocked. Version4 evidence remains
  historical. See beta2-site-deployment, beta2-hosted-smoke and beta2-hosted-integrity.
- Patched source pins cross-spawn7.1.2 and affected minimatch11.x to11.0.10.
  Frozen dependency audit is clear. Details: docs/SECURITY_UPDATE_2026-12-05.md.

## Codex completed work

- Post-merge CI run 47488148912 on a4ea67c passed Linux, macOS, Windows and
  security. `pr36-master-ci-final.json` records the exact jobs. The earlier
  pending post-merge observation is superseded; do not repeat PR #36 or deployment.
- New source-only follow-up: `internal/gitops/driver_test.go` automates the Git
  merge-driver audit for repository, global-file and environment settings. All
  three cases and real native-Git positive controls pass locally. A deliberately
  unsafe-root mutation failed as expected; `git.go` was restored byte-for-byte.
  No production, dependency, API, website or release asset change is included.
  Current-branch CI must separately verify portability/container coverage. Local
  Docker Desktop is unavailable; do not turn skipped container tests into PASS.
  Full local race run: 16 packages, 197 test/subtest passes, four explicit
  container skips, zero failures; vet/static build/web12/a11y9 pass. Exact source,
  command and log hashes: docs/evidence/git-driver-regression-local.json.

- The new hosted-integrity selector supports explicit version-bound local proofs,
  bounded/path-validated input and a separate current-manifest file; historical
  manifests remain intact. Invalid arguments clear stale success without echoing
  their values. All 139 tests, 5 Worker / 12 web / 9 accessibility checks and actual Site version 4 all 97 hash/header
  checks pass. The initial missing-binary test setup failure is retained separately.
  See docs/evidence/beta2-hosted-checker-regression.json. These ops changes are
  outside the tagged runtime source; PR #36 reports their final-head CI separately.
  After redirect refusal was added, 139 tests passed again (113046.6438ms,
  zero failures/skips). The actual Site version 5 checker passes with the LF manifest's
  exact byte hash tied to Git; the earlier Site version 4 regression is retained.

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
- PR #35's first macOS job 145481908092 caught a path-alias CLI guard failure.
  A directory junction reproduced it locally (5PASS/1FAIL); canonicalizing both
  paths fixes it without weakening denials. After correction: focused10PASS,
  full138PASS/no skips or failures, web12PASS, a11y9PASS. Exact local record:
  docs/evidence/beta2-release-entry-regression.json. All nine final-head CI checks
  subsequently passed before normal integration. The initial failure is retained.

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
- atlas-git-driver-regression / codex/git-driver-regression owns source-only
  PR #37 and its execution-boundary tests. No runtime release or Site update is
  needed for this branch. Its final-head CI remains authoritative for integration.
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

- go build -o bin/atlas ./cmd/atlas (bin/atlas.exe on Windows), then
  go test -race ./...; go vet ./...; pnpm test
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

Check PR #37's current GitHub state for final-head CI and integration. If it is
still open, finish those checks and integrate normally with expected head and
fresh protection/base checks. If merged, do not repeat it. PR #36 and its
post-merge CI are complete. The release and Site
are already public/verified; do not retag or redeploy for bookkeeping. Optional provider/OpenCrawl trials
remain separate and require the outstanding approval/endpoint.
This beta is not a production certification or a real-agent productivity claim.

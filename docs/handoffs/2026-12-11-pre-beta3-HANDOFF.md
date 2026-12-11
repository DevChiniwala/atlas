# ATLAS coordination handoff

Updated 2026-12-11. This is the current coordination record. Older checkpoints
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

- PR #41 merged normally at d4693be521d2e3459b596f7a1dfc26041f3f8944 after all
  nine relevant checks passed: core48614120890 and native48614120798. The actual
  merge has expected parents c1b9874/6bb56a3 and tree23248ebc, identical to the
  tested candidate. All five downloaded native artifact digests/source/script
  identities and15-check results pass. See docs/evidence/pr41-integration.json.
  Post-merge CI is a separately dated observation; do not repeat this merge.
- The runtime follow-up reproduces and fixes inherited Codex output pipes that
  hung cancellation, parent exit or malformed-output handling. Failed/truncated
  streams close the observed session as failed. It also fixes the linker version
  ignored by both CLI version spellings, with actual binary/package assertions.
  Before-fix tests fail; focused after-fix race tests pass. Final Go1.27.5 /
  Node22.24.0 local checks pass16 packages/205 pass records (four explicit
  container skips), vet, Node139, static export, web12/a11y9, five cross-builds
  and extracted Windows15-check package. Nonroot WSL2 runs the actual development
  Linux archive with seven static checks and both linked-version assertions.
  Frozen dependency audit reports zero advisories;237 components retain notices.
  Exact source/log/package/toolchain hashes: docs/evidence/runtime-hardening-local.json.
  Earlier Go1.27.4/Node22.23.5 regression proof remains in runtime-initial-local.json.
  New official compiler/runtime security pins and both image digests are reviewed;
  new verifier execution/current-head CI remain required before integration.
  Source declares beta.3 as an unpublished candidate; Site5 remains beta.2.
- PR #38 merged normally at c1b98740dbb256e5dce78db11f01fa36c44b478f.
  Its tested/merged tree is 24f48361. Final-head run 47622344059 and post-merge
  run 47624674208 passed all four required jobs. Do not repeat that integration.
- Launch hardening requires an explicit published-release tag/source pair before
  Git/network access; manual dispatch has no default, and PR native checks pin
  beta.2. The regression failed before the fix (5PASS/1FAIL) and passes after it.
  Existing beta.1 identity, pure-helper fixtures and immutable assets are retained.
  Security/conduct and release instructions now reflect observed public status.
- Support forms/PR template integrate Claude's committed project work from
  911723006f41af773ef6c61ea0dee6866d34eeba, adapted with sanitized reproduction,
  explicit test/skips and private vulnerability guidance. Claude's branch and its
  unrelated backend/UI work are preserved. No dependency or license is added.
  Focused10, Go race16 packages/197 pass records (four explicit no-image container
  skips), vet/build, Node139, static export, web12/a11y9 pass locally. Exact raw-log
  hashes and limitations are recorded in docs/evidence/launch-hardening-local.json.
  All nine PR #41 jobs subsequently passed before normal integration; the
  exact merge/tree and downloaded native-artifact checks are recorded above.
- PR #37 merged normally at 3ae8422cde87f3c8df5511017607f092381dbe3b.
  Its tree a9130572 matches the tested PR candidate. Both final-head run
  47501568207 and post-merge run 47504114008 passed all four required checks,
  including real Linux Docker/browser suites. See
  [the CI record](docs/evidence/pr37-master-ci-final.json).
- The launch-documentation follow-up corrects README claims that still called
  the public Site a private preview and denied a public release. Website status,
  deployment instructions and acceptance records now distinguish public beta.2 /
  Site version 5 from historical versions. Original website status is archived
  intact. Current release metadata/digests and anonymous HTTP availability were
  rechecked; the prior full hosted QA remains separately dated evidence.
  Local CLI/static builds, race16 packages/197 pass records, vet, Node139,
  web12 and accessibility9 pass. Four local container tests are explicitly
  skipped without a selected image; current-branch CI remains separate.
  Exact commands/hashes and setup retries: docs/evidence/launch-docs-local-checks.json.
- Post-merge CI run 47488148912 on a4ea67c passed Linux, macOS, Windows and
  security. `pr36-master-ci-final.json` records the exact jobs. The earlier
  pending post-merge observation is superseded; do not repeat PR #36 or deployment.
- New source-only follow-up: `internal/gitops/driver_test.go` automates the Git
  merge-driver audit for repository, global-file and environment settings. All
  three cases and real native-Git positive controls pass locally. A deliberately
  unsafe-root mutation failed as expected; `git.go` was restored byte-for-byte.
  No production, dependency, API, website or release asset change is included.
  Final-head and post-merge CI verify portability/container coverage. Local
  Docker Desktop was unavailable for that original run; do not relabel skips as PASS.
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
  needed for this branch. Its normal merge and post-merge CI are complete.
- atlas-launch-docs-dec06 / codex/launch-docs-dec06 owns the published-state
  documentation correction and PR #37 final CI record. PR #38 integration and
  post-merge CI are complete.
- atlas-launch-hardening-dec09 / codex/launch-hardening-dec09 owns explicit native
  release selection, support templates and current policy/runbook corrections.
  PR #41 is merged; its branch stays frozen at6bb56a3. Do not repeat the merge.
- atlas-provider-lifecycle-dec10 / codex/provider-lifecycle-dec10 owns the bounded
  stream/version fixes, their tests and beta.3 preparation. It normally integrated
  protected master d4693be without touching original/Claude work. Build and test
  this candidate separately; no beta.3 tag/package/Site result is implied yet.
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

Use the pinned Go1.27.5, Node22.24.0 and pnpm10.33.2. On Windows dot-source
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

PR #41's normal integration is complete. The runtime follow-up's local final
compiler/runtime pair is tested. Finish its associated PR's current-head protected
CI, then integrate normally. Do not replace those jobs with PR #41's checks.
Actual runtime changes require a new immutable beta.3 from tested protected
master, all eight actual assets/attestations/SBOM, and all five native archive
checks. Only then update the existing Site and repeat hosted QA. Do not replace
either prior release or relabel its proof. See docs/RUNTIME_UPDATE_2026-12-10.md.
Authenticated provider/OpenCrawl trials remain separate and require the
outstanding quota approval/endpoint. The existing notification inbox confirmation
is complete; do not repeat it. Do not open evidence-only bookkeeping PRs.
This beta is not a production certification or a real-agent productivity claim.

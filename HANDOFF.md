# ATLAS coordination handoff

Updated 2026-12-11. Read ATLAS_MASTER_BUILD_PROMPT.md and AGENTS.md before implementation.
Earlier handoff/status are preserved verbatim in [pre-beta.3 archives](docs/evidence/pre-beta3-document-archives.json).
Do not repeat completed merges, releases, dispatches or deployments.

## Current release and website

- **Beta.3 is published**, release 477290732 at 2026-12-10T20:37:56Z, from
  83f4d80a97777f1b4633a90dc7e86ec5e1159173. PR #42 merged normally after all nine
  relevant jobs passed; tested/merged tree 94d20d04 matches. Post-merge 48633195486
  passes all four required jobs. Annotated tag 426bb1e7dbf4ecb7363843e1951ed6e4f6e92e16
  resolves to that source. [Integration](docs/evidence/pr42-integration.json),
  [post-merge CI](docs/evidence/pr42-master-ci-final.json).
- Tag run 48635198699 passes three platforms, security and publisher. All eight
  actual anonymous assets/checksums and exact repo/workflow/tag/source attestations
  pass with self-hosted runners denied. The actual 238-component SBOM passes
  CycloneDX 1.6 structural schema validation; **format annotations are not asserted**.
  [Release proof](docs/evidence/beta3-release-verification.json),
  [release CI](docs/evidence/beta3-release-ci-final.json).
- Native run 48642936020 executes all five actual beta.3 archives, 15 logical checks/
  14 commands each, including both version and --version. Downloaded report
  artifacts match digests, clean harness source/script and job timing. These are
  static/mock package checks, not Docker or live-provider evidence.
  [Native proof](docs/evidence/beta3-native-published-five.json).
- Existing public Site **version 6** is deployed at
  https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site from separate
  source 0afa6f7fe0f29056517a78e5b877f95c0ff0be74. Deployment
  appgdep_6b1b739dfc808191923685bdbfaf0dc5 returned terminal succeeded at
  2026-12-11T03:53:13Z. Existing identity/audience/locked V2 design/builder are
  preserved; all 97 static files and emitted Worker match validated bytes.
  No engine, local state, sessions or credentials are hosted.
  [Deployment](docs/evidence/beta3-site-deployment.json).
- Actual anonymous hosted QA passes 97 byte hashes/five headers, HTTP304/HEAD/
  405/308, 12 public routes, themes 320–3840px, mobile navigation, five beta.3 links
  and all six fixture dashboard tabs. Normal CSP/page errors and API requests are
  zero; an injected unapproved script is blocked. Current manifest describes6.
  [Browser](docs/evidence/beta3-hosted-smoke.json),
  [integrity](docs/evidence/beta3-hosted-integrity.json).
- Beta.1/beta.2 tags/assets and Site version 5 proof remain unchanged. Beta.1 retains its
  public dependency advisory; old native/provenance success is not security
  clearance. [Security note](docs/SECURITY_UPDATE_2026-12-05.md).

## Codex completed work

- Reviewed the open PR batch in isolated codex worktrees. PR44 merged normally at
  0df94bb after all nine relevant jobs and all five native artifact bindings passed;
  its post-merge48722928528 also passes all four jobs. Original24–27 are merged.
- Product candidate codex/review-infrastructure-dec11 retains original29/31/39/40
  heads with the reviewed corrections. All17 local commands pass at clean source
  74b8015: Go race16 packages/220 pass records (four explicit no-image skips),
  Node140, vet/build, formatter/static export, web12/a11y9, workflow lint, five
  cross-builds/packages, clean provenance and actual Windows15 package checks.
  [Commands, file hashes and limits](docs/evidence/product-review-local.json).
- Fixed repeated-clock task transitions, transaction rollback/error classification,
  raw API query diagnostics and policy-init directory aliases. Symlink/junction
  cases fail before and pass after with zero Windows skips. Existing policy bytes
  remain intact; task completion remains advisory. Compatible React/DOM19.3.1 and
  Playwright1.65.2 are tested; Node typings stay22.x and TypeScript stays6.0.3.
- Retained the approved logo, corrected setup/API guides and parsed/rendered five
  README diagrams in both themes, including visual inspection. Historical generated
  reports are restored byte-for-byte. PR28/30 remain held with reproduced reasons.
  The candidate PR's GitHub state is authoritative for current-head CI/integration;
  check it before taking action and never repeat a completed merge. Published
  beta.3/Site6 are separate immutable sources. Original dirty master and Claude's
  unpublished foundation-wave-a work remain untouched.

- Bounded inherited Codex stdout/stderr on cancellation, parent exit and malformed
  JSON; failed/truncated streams project failed sessions. Compiled fake-process
  tests hold inherited pipes open past assertions and reproduce original failures
  without provider calls. Fixed the ignored linker version with actual binary/
  native-package assertions for both spellings. I/O bounds do not establish all
  detached-descendant termination, remote cancellation or refunded quota.
  [Runtime proof](docs/evidence/runtime-hardening-local.json).
- Pinned Go 1.27.5/Node 22.24.0 and reviewed immutable verifier image digests after
  security releases. Final local race checks pass 16 packages/205 test-subtest
  records (four explicit no-image skips), vet, Node 139, static build, web 12/a11y 9,
  five cross-builds and Windows15-check package. Nonroot WSL2 executes the actual
  development Linux archive with seven static checks and both versions. These
  development archives are separate from actual published native proof.
- Fresh anonymous protected-master clone passes all 16 build/preparation commands,
  five clean-provenance packages and native Windows extraction.
  [Clean-source proof](docs/evidence/beta3-clean-source-build.json).
  The released tag's Linux CI separately executes the new approved verifier and
  full Docker/browser suites; macOS/Windows skip Linux-only steps.
- Published/verified release and Site version 6 through existing authorized workflows.
  Static export/API contracts are unchanged; original dated proofs remain intact.
- Promoted native PR compatibility to verified beta.3/source 83f4d80. Manual
  dispatch still requires explicit tag/source with no default. Historical beta.1
  identity/helper fixtures remain. This ops/docs promotion requires its own
  current-head CI before normal integration; earlier release CI is not later-PR proof.
- This promotion's local checks pass focused 10, Go race 16 packages/205 pass
  records (four explicit no-image skips), vet/CLI build, Node 139, static export,
  web 12/a11y 9, actionlint and workflow formatting. Generated historical reports
  were restored byte-for-byte. [Exact commands and scope](docs/evidence/beta3-promotion-local.json).
- Completed earlier normal integrations: #41 support/native-selection denials at
  d4693be, #38 public-state docs at c1b9874, #37 Git-driver boundary regressions at
  3ae8422 and #35 dependency replacement at 89dda699. Dated evidence remains intact.
  No unrelated Claude work or billing controls changed; CI is not independent review.
- Offline Git/TypeScript conflicts, exact candidate verification/receipts/staging
  CAS, SQLite temporal graph/coordination/recovery, local API/MCP, metadata
  adapters, optional context/board consent/reconciliation and 24-case synthetic
  benchmarks have scoped tests. Unsupported analysis is UNKNOWN; missing checks
  are NOT_VERIFIED. History cannot authorize integration.

## Worktrees and integration rules

All repositories/tools/caches/private evidence stay on D:. Use DevChiniwala only,
without switching global auth. Preserve original dirty master and Claude worktrees;
never reset, clean, rebase or concurrently edit them.

- atlas-provider-lifecycle-dec10 / codex/provider-lifecycle-dec10 is frozen at 7bf66bb
  after PR #42. Do not repeat its merge.
- atlas-beta3-release-dec11 / codex/beta3-release-dec11 is the clean anonymous
  release checkout at 83f4d80. Do not edit tagged source or recreate its tag/assets.
- atlas-beta3-release-record / codex/beta3-release-record owns current publication
  records, current manifest/docs and native PR-pin promotion. Complete its own
  final-head CI and normal expected-head integration.
- atlas-site-preview is a DIFFERENT source repo at 0afa6f7f. Preserve manifest
  project_id appgprj_6b0829817a648191b0ca4966bd0e4e1d, public audience, retained
  builder and design. Deployment6 is terminal succeeded: no repeated status poll,
  deployment or audience change is needed.

Use codex/* branches and normal expected-head PR merges. Master requires four
strict Actions-app-bound checks including security, admins included, conversations
resolved and no force/deletion. Review count is zero; never imply independent
approval, bypass protection or push main directly.

## Authorization and external limits

Public source/packages/docs, existing Site, normal protected integration and beta.3
were explicitly authorized. Do not ask again. The owner confirmed security-inbox
monitoring; no dummy report, email address or repeated confirmation is needed.

Paid provider-call approval is unanswered; no authenticated Claude/Codex trial ran.
No real OpenCrawl endpoint was supplied. Client auth status/mocks are not live
interoperability evidence. Capture/uploads/board posts remain explicit opt-ins.
No global agent/billing changes, model calls or social/email announcements.

## Validation and next action

Use Go 1.27.5, Node 22.24.0, pnpm10.33.2. On Windows dot-source
D:/OpenSource/Enter-OpenSource.ps1, then explicitly select the owned checkout.

- go build -o bin/atlas.exe ./cmd/atlas (bin/atlas on Unix)
- go test -race ./...; go vet ./...; pnpm test
- pnpm --filter @atlas/web build
- node scripts/web-smoke.mjs; node scripts/a11y-smoke.mjs
- node scripts/publication-smoke.mjs; node scripts/website-v2-smoke.mjs
- node scripts/hosted-smoke.mjs --require-headers
- node scripts/hosted-integrity-smoke.mjs

Fixture browser scripts require approved ATLAS_DEMO_EVIDENCE; never substitute
static-only approval. Local container skips remain explicit; Linux CI provides
actual approved-image execution. Record exact commands/source/time/hashes/skips.

Finish native-pin/publication-record promotion through its own passing checks and
normal protected integration. No runtime tag or Site deployment is needed for
this ops/docs batch. Then prioritize reproducible user/adversarial feedback and
separately authorized provider/OpenCrawl trials. Do not create evidence-only PR
loops or relabel old proof. This is a public early beta, not production certification
or measured real-agent productivity.

## Reviewed source improvements — unreleased

PR #43 is already normally merged at f8464a7; its post-merge48714899555 now passes
all four jobs, including real Linux Docker/browser suites. Do not repeat it.
See docs/evidence/pr43-master-ci-final.json. Beta.3/source83f and Site6 remain
the published versions; the following new task command requires a source build.

codex/review-infrastructure-dec11 reviews remote PR40 head784ac466 in its own
worktree. Current master's version/stream/security fixes and privacy templates
are retained. Two real PR40 regressions are reproduced and fixed: repeated-clock
retry events collided, and API query failures logged raw request values. State
and event remain one transaction; completion stays advisory. Focused3 cases and
two CLI classification/authority tests pass; full current-head checks are pending.
Unsupported config-only linters and the broken binary-only installer are removed
from this candidate rather than called verified tooling. Guides follow actual
17-route Go API and absolute in-image policy commands. See infrastructure-regressions.
Original master/Claude foundation-wave-a worktree and unpushed commits are untouched.

### Init path confinement — unreleased source

The reviewed init path now uses root-relative handles and rejects observed policy
directory/file aliases, including Windows junctions, before initializing the ledger.
Two real Windows cases fail before and pass after (zero skips); existing regular
policy content is preserved and newly created policy remains unapproved. This is
not a same-privilege filesystem transaction. Full combined-source checks remain
pending. See [exact regression](docs/evidence/init-alias-regression.json) from the
root, or `docs/evidence/init-alias-regression.json`. Published beta.3/Site6 unchanged.

## Current review batch — 2026-12-11

PR #43 is already merged normally at f8464a7 with all nine relevant PR jobs passed
and identical tested/merged tree ec65da07. Do not repeat its promotion or merge.
Its automatic post-merge CI is separately observed; earlier pending records are dated.

User explicitly authorized review, fixes and normal merges of the open PRs.
codex/review-actions-dec11 owns the combined #24–#27 action candidate and its
research/notices/evidence. Original bot heads are preserved in ancestry. Require
its final combined core/security/native checks before normal integration.
codex/review-infrastructure-dec11 separately owns fixes to remote PR #40;
the original dirty master and Claude foundation-wave-a worktree are untouched.
Do not merge TypeScript7 merely to clear the queue: old PR #30 has real missing
Compiler API failures and upstream7.0 documents that no compatible API ships.
Live provider calls/OpenCrawl endpoint remain unverified and separately consent-bound.

### Codex completed work — current review batch

PR44 normally merged0df94bb, identical tested tree d873cc43, all nine jobs PASS;
five native artifact ZIP digests/source/script/timing bindings checked. Original
24–27 are indirectly merged. Current product candidate preserves original29,31,39,40
heads plus review fixes. It retains current runtime/privacy/landing controls, fixes
task event collisions, API diagnostics and init aliases, adds real React rendering
regression, corrects guides and retains the approved logo. Five README diagrams
parse/render and were visually inspected in both themes. No public release/Site
is changed. Full combined source checks and protected integration remain pending.
Claude foundation-wave-a and original dirty master are untouched. PR28/30 remain
unmerged; no paid provider/OpenCrawl call, upload, board post or announcement.

# Implementation status

Updated 2026-12-11. Earlier milestones/failures/commands are preserved in
[the pre-beta.3 status](handoffs/2026-12-11-pre-beta3-IMPLEMENTATION_STATUS.md).
Complete means the stated scope has evidence, not arbitrary-project/provider support.

## Completed review batch and current source candidate

PR44 merged normally at 0df94bb after all nine relevant jobs and verified five-target
native artifact bindings. Its post-merge48722928528 passes all four jobs. Original
PRs24–27 are merged. [Integration](evidence/pr44-integration.json).

The codex/review-infrastructure-dec11 candidate retains original29/31/39/40 with
reviewed fixes. All17 local commands pass at clean source74b8015: Go race16
packages/220 pass records, four explicit no-image container skips, Node140,
vet/build, formatter/static export, web12/a11y9, workflow lint, five development
cross-builds/packages, clean provenance and native Windows15 package checks.
[Exact commands, file hashes and results](evidence/product-review-local.json).
Its current-head GitHub PR CI/integration state is authoritative; earlier local
results do not replace the protected gate. Do not repeat completed merges.

Completed source fixes: task transition lineage and rollback, correct error exits,
API query-log privacy and root-relative policy initialization. Real Windows
symlink/junction cases fail before and pass after; policy content is preserved.
React/DOM19.3.1 render together, Playwright1.65.2 passes local browser checks,
Node22 typings match the runtime, and all245 collected dependencies retain notices.
Five README diagrams render in both themes;82 relative links across8 documents
pass. Detailed [regressions](evidence/infrastructure-regressions.json),
[init evidence](evidence/init-alias-regression.json),
[dependencies](evidence/dependency-review.json),
[diagrams](evidence/readme-diagrams-local.json) and
[links](evidence/product-review-links.json) retain their exact scopes.

Held: PR28's Node26 typings and PR30's TypeScript7 incompatible Compiler API.
Unverified: authenticated provider/OpenCrawl trials; no credentials/cost approval
was supplied. Local skips are not Docker passes; candidate CI must exercise the
Linux Docker/browser suites. New source fixes are unreleased; beta.3 and Site6
remain unchanged. Claude's unpublished foundation-wave-a work is a separate review.
The dated sections below retain their original pre-integration/pending scope.

## Current published release and website

**Beta.3 is published** from 83f4d80a97777f1b4633a90dc7e86ec5e1159173 after normal
PR #42 integration. All nine relevant jobs passed; tested/merged tree 94d20d04
matches. Post-merge 48633195486 passes all four required jobs.
[Integration](evidence/pr42-integration.json), [post-merge CI](evidence/pr42-master-ci-final.json).

Annotated tag 426bb1e7 resolves to that source. Tag run 48635198699 passes three
platforms, security and publisher; release 477290732 published 2026-12-10T20:37:56Z.
All eight actual anonymous assets/checksums and exact-source attestations pass,
self-hosted runners denied. The actual 238-component SBOM passes CycloneDX 1.6
structural schema; **format annotations are not asserted**.
[Release](evidence/beta3-release-verification.json), [release CI](evidence/beta3-release-ci-final.json).

Native run 48642936020 passes all five actual beta.3 archives, 15 logical checks/
14 commands each, including both linked version spellings. Downloaded reports
match digests, clean source/script and timing. Static/mock native checks are
separate from actual Linux CI approved-container/browser execution and do not
prove authenticated providers. [Native proof](evidence/beta3-native-published-five.json).

Site version 6 deployed successfully2026-12-11T03:53:13Z from separate source 0afa6f7f.
Anonymous hosted QA passes 97 byte hashes/five headers, HTTP304/HEAD/405/308,
12 routes, themes 320–3840px, mobile navigation, five beta.3 links and six fixture
tabs. Normal CSP/page errors and API requests are zero; injected inline script
is blocked. Existing identity/public audience/design/builder are preserved; only
static output/notices are deployed. Current manifest describes6; prior manifests,
beta.1/beta.2 tags/assets and dated proofs remain intact.
[Deployment](evidence/beta3-site-deployment.json), [browser](evidence/beta3-hosted-smoke.json),
[integrity](evidence/beta3-hosted-integrity.json).

## Runtime fixes and exact local evidence

Inherited Codex descriptors are bounded on cancellation, parent exit and malformed
input; incomplete streams project failed sessions. Compiled fixtures hold inherited
pipes open past assertions and reproduce original failures without provider calls.
Both CLI spellings now read the linker version, tested in actual compiled binaries
and extracted packages. I/O bounds do not establish detached-descendant termination,
remote cancellation or refunded quota. [Runtime scope](RUNTIME_UPDATE_2026-12-10.md).

Final Go 1.27.5/Node 22.24.0 local checks pass race 16 packages/205 test-subtest records,
zero failures/four explicit no-image container skips; vet, CLI/static builds,
Node 139, web 12/a11y 9, five cross-builds and Windows15-check package. Nonroot WSL2
runs the actual development Linux archive with seven static checks/both versions.
Frozen audit reports zero advisories;237 local components retain notices. Scanner
data predating official December security releases does not clear those fixes;
official tool/image pins and license texts are separately recorded.
[Final local proof](evidence/runtime-hardening-local.json),
[original failures/earlier tools](evidence/runtime-initial-local.json).

Fresh anonymous protected-master clone passes all 16 build/preparation commands,
five clean-provenance packages and native Windows extraction. This development
proof is separate from published native archives. Public-mode local export passes
all 10 preparation commands before Site packaging.
[Clean source](evidence/beta3-clean-source-build.json), [export](evidence/beta3-public-export.json).

## Implemented and tested

| Area | Actual behavior and evidence | State |
|---|---|---|
| CLI / Git truth | Offline immutable snapshots, worktree discovery, merge-tree textual classification; no implicit active-tree mutation | Complete within documented scope |
| TypeScript impact | Compiler-bound exported contracts/consumers, local tsconfig/references and explicit snapshot dependency context; unsupported coverage UNKNOWN | Complete within documented scope |
| Candidate verification | Bounded nonroot/network-off immutable-image runner, manifest/tree/policy binding; required missing/failed checks cannot PASS | Complete; real approved-image CI |
| Receipts / landing | Immutable evidence, recheck inputs/target/policy/lease, expected-old staging CAS; stale/failed/repeated landing denied | Complete; adversarial tests |
| SQLite / graph / coordination | WAL migrations, ordered idempotent events, transactions, scoped fenced leases, versioned symbols/decisions and staleness | Complete single-host scope |
| Local API / MCP | Token/origin/path boundaries, explicit asynchronous approved verification, status/cancellation; mock process-error recovery | Complete within documented contract |
| Claude / Codex adapters | Local explicit install/uninstall preserving unrelated settings, metadata normalization, honest capability flags | Complete local/mock; live UNVERIFIED |
| Optional OpenCrawl | Runtime discovery, bounded explicit context/board consent, untrusted history, ambiguous-delivery fence and read-only reconciliation | Complete mock; real UNVERIFIED |
| Website / dashboard | Locked V2 static export, both themes, interactive fixture/live local graph and jobs, docs/downloads, public token isolation | Complete local/hosted beta.3 |
| Static hosting | Exact97 assets in supported Worker, five headers, per-document script CSP, no-transform, HEAD/304/404/405/308 | Site version 6 actual hosted PASS |
| Packaging / provenance | Actual five beta.3 runtime archives, eight exact-source attestations, 238-component structural SBOM schema and all five native15-check results validated | Published/verified |
| Benchmark harness | 24 deterministic labeled synthetic cases, real Git/path/compiler/optional-container comparisons and raw results | Complete synthetic; no agent-effectiveness claim |

## Integration tooling and documentation

Native verification requires explicit tag/source inputs before Git/network access
and invalidates stale successful reports. Manual dispatch has no default. PR
compatibility now pins verified beta.3/source 83f4d80; this promotion batch needs its
own passing current-head jobs before normal integration. Historical beta.1 identity
and helper fixtures remain intact. [Reproduction](PUBLISHED_RELEASE_TESTS.md).

Earlier PR #41/#38/#37 support/native-selection/docs/Git-driver changes completed
normal integration and source-bound CI; original failures and local container
skips remain in the archived status. Do not repeat those merges.

The beta.3 pin/publication-record batch passes focused 10, Go race 16 packages/
205 pass records (four explicit no-image skips), vet/CLI build, Node 139, static
export, web 12/a11y 9, actionlint and workflow formatting. Historical generated
reports are restored exactly. [Commands and scope](evidence/beta3-promotion-local.json).

## Partial, blocked and unverified

- Authenticated Claude/Codex: installed/configured client status was observed;
  actual adapter model calls await explicit quota approval. No calls/credits used.
- Real OpenCrawl: no supplied endpoint; CI uses local MCP mocks. No remote upload
  or board write is claimed. Core stays offline-capable when it is unavailable.
- Cross-machine coordination, PostgreSQL, cross-repository/language analysis,
  autonomous repair and automatic board retry are roadmap work, not shipped features.
- SQLite leases are local advisory coordination; hooks are bypassable. A local
  hash/ledger is not an identity signature or distributed consensus.
- Container isolation is defense in depth. Unsupported TypeScript programs return
  UNKNOWN; static NO_DETECTED_CONFLICT does not establish semantic correctness.
- Real-user effectiveness, productivity, uptime, physical-device accessibility
  certification and an independent security audit have not been measured.

## Next milestone

Complete this native-pin/publication-record promotion through its own checks and
normal protected integration. No runtime tag/asset replacement/Site deployment is
needed. Then collect reproducible user/adversarial feedback and separately
authorized authenticated provider/OpenCrawl evidence. Security inbox monitoring
is confirmed; do not request it again or create a dummy report. No public
announcement or paid provider call is implied. Avoid evidence-only PR loops.

## Reviewed infrastructure candidate — unreleased

The new task update command, CLI extraction and verbose operation diagnostics are
source improvements, not part of the immutable beta.3 downloads or Site6. The
review fixes repeated-clock event collisions, excludes raw query values from
logs and distinguishes rejected task updates (exit2) from storage failures (exit4).
Task completion never creates verification receipts. Actual before2FAIL/1PASS and
after3PASS evidence is in infrastructure-regressions.json; new CLI denial/authority
fixtures pass separately. Full-suite/current-head CI remains a separate gate.
Unexecuted linter configs and the binary-only installer are excluded. Core schema,
API routes, receipt authorization and published artifacts are unchanged.

### Init path confinement — unreleased source

The reviewed init path now uses root-relative handles and rejects observed policy
directory/file aliases, including Windows junctions, before initializing the ledger.
Two real Windows cases fail before and pass after (zero skips); existing regular
policy content is preserved and newly created policy remains unapproved. This is
not a same-privilege filesystem transaction. Full combined-source checks remain
pending. See [exact regression](evidence/init-alias-regression.json). Published beta.3/Site6 unchanged.

## Open-PR action review — 2026-12-11

The #24–#27 candidate updates four remotely executed MIT GitHub Actions with
verified upstream tag/commit bindings. The product remains Go1.27.5/Node22.24.0.
Explicit go.sum cache keys, disabled Node package-manager caches and ZIP artifacts
preserve existing proof/privilege boundaries. Original PR head commits are retained.
Local checks and current-head hosted execution are distinct; require completed
combined platform/security/native jobs before merging. This does not publish a
runtime or redeploy the Site. Exact local commands are recorded in
[action review evidence](evidence/actions-review-local.json).

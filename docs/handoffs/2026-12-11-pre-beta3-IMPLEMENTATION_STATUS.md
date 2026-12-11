# Implementation status

Updated 2026-12-11. Earlier milestone/test records are preserved in
[the prior status](handoffs/2026-12-05-pre-beta2-IMPLEMENTATION_STATUS.md).
This file distinguishes implemented code, observed execution and external limits.

## Runtime beta.3 candidate — implemented, not published

Codex output ingestion now bounds inherited descriptors on cancellation, parent
exit and malformed input, projecting failed sessions rather than hanging. CLI
version output now reads the release linker's value. New compiled-process and
native-package assertions reproduce both original defects and test the fixes.
Bounded I/O does not establish detached-descendant termination, remote request
cancellation or refunded provider quota. No model is called by these fixtures.

The final Go1.27.5 / Node22.24.0 local run passes race16 packages/205 test-subtest
records, zero failures, four explicit no-image container skips; vet, CLI/static
builds, Node139, web12/a11y9, all five cross-builds and native Windows15-check
extraction. Nonroot WSL2 executes the actual development Linux archive with seven
static checks and both version spellings. Frozen dependency audit reports zero
advisories;237 local components retain notices. Exact commands, tested source,
archive/toolchain hashes and scope: [final local proof](evidence/runtime-hardening-local.json).
It is dirty-source development evidence, not published-archive proof. The
[initial Go1.27.4 run](evidence/runtime-initial-local.json) retains original
failing cases and focused after-fix log hashes. New security pins/image execution
and final-head CI remain separate gates. Source declares beta.3; no new
tag/uploaded archive/Site is claimed.
[Fixes and remaining gates](RUNTIME_UPDATE_2026-12-10.md).

## Launch support and explicit native verification

Published native verification refuses missing/empty/incomplete tag/source inputs
before Git/network access and invalidates prior successful reports. Manual
dispatch has no release default; PR compatibility jobs pin actual beta.2. The
before-fix regression records 5PASS/1FAIL; after-fix focused checks pass10/10.
Historical beta.1 assets/identity and pure helper fixtures are preserved.

Security policy reflects the published beta and confirmed monitored inbox without
claiming actual report delivery. Support forms and the PR template integrate
existing Claude project work with privacy/evidence guidance; conduct and release
instructions distinguish current policy from historical publication commands.
Claude's separate branch and unrelated changes are untouched.

Local 2026-12-09 checks pass: Go race16 packages/197 test-subtest records, vet,
CLI/static builds, Node139, web12 and accessibility9. Four container tests are
explicitly skipped without a selected image; UI evidence is separate from Docker
execution. The native workflow passes actionlint and issue-form syntax was parsed
with Prettier. Hosted GitHub form rendering is not yet verified. Exact commands,
source hashes and limits: [local record](evidence/launch-hardening-local.json).
All nine final-head jobs subsequently passed (core48614120890/native48614120798).
PR #41 merged normally at d4693be with exact tested/merged tree23248ebc. The five
downloaded native reports match archive digests, clean harness source/script,
beta.2 source/tag and15 checks each. [Integration proof](evidence/pr41-integration.json)
separates these actual beta.2 static/mock package results from Docker/provider
coverage and the unpublished beta.3 candidate. Post-merge CI remains separate.

PR #38 merged at c1b9874 with exact tested tree24f48361. Final-head47622344059 and
post-merge47624674208 both pass all four required jobs; no repeat merge is needed.

## Current source-only hardening

[PR #37](https://github.com/DevChiniwala/atlas/pull/37) merged normally at
3ae8422cde87f3c8df5511017607f092381dbe3b with tested/merged tree a9130572.
Its final-head run 47501568207 and post-merge run 47504114008 both passed all
four required platform/security jobs. Exact post-merge jobs and coverage:
[CI record](evidence/pr37-master-ci-final.json).

Post-merge a4ea67c CI run 47488148912 passes all four platform/security jobs.
The new Git execution-boundary regression covers repository, temporary global-file
and process-environment custom drivers with a real native-Git positive control.
All three cases pass locally; an unsafe-root mutation is caught and production
bytes are restored exactly. Full local Go race checks pass 16 packages with 197
test/subtest results, zero failures and four container tests skipped because
Docker Desktop was unavailable for that local run. `go vet ./...` passes.
The completed Linux CI separately runs explicit container checks and the browser
suite; local skips are retained rather than relabeled as executed tests.
There is no shipped runtime, API, dependency, release or hosted-site change.
Static export, web smoke12 and accessibility9 also pass locally using the
approved fixture. UI checks do not establish local container execution.
Exact commands and scope: [local evidence](evidence/git-driver-regression-local.json).

The launch-documentation audit corrects stale README/private-preview and release
publication claims, updates website/deployment status, and preserves the
earlier website status verbatim. Public beta.2 metadata and all eight asset
digests still match the recorded release, and anonymous Site HTTP returns 200
on 2026-12-06. This availability observation does not replace the dated full
97-asset hosted QA. Current documentation-branch checks are tracked in its PR.
Local validation passes CLI/static builds, Go race (16 packages, 197 test/subtest
passes, four explicit no-image container skips), vet, all 139 Node tests, web12
and accessibility9. [Exact local commands/evidence](evidence/launch-docs-local-checks.json)
include the corrected workspace setup and historical-archive review scope.

## Current release gate

Released source 89dda699 includes normal PR #35 integration with exact tested
tree 9acd83d3. All nine final-head checks passed, including Linux Docker/browser;
see evidence/pr35-integration.json. Actual beta.2 release 469970584 published at
2026-12-05T03:00:11Z from that exact source. All eight downloaded artifacts and
their exact-source attestations pass; actual 238-component SBOM schema PASS.

The annotated beta.2 tag 1f896712 now points to that exact source. Tag workflow
47467657185 passed four source/security checks and publisher. Native run 47471038060
passes all five actual published archives,15 checks each, with downloaded artifact
digests/source/script/timing verified. Site version 5 deployed successfully from d7b0080d
at 2026-12-05T05:29:00Z. Actual anonymous hosted checks pass97 original byte hashes,
five headers, HTTP304/HEAD/405/308, enforced CSP denial control and12 routes,
both themes/mobile/downloads/dashboard token isolation with zero API/page errors.
Exact deployment and QA evidence is in beta2-site-deployment / beta2-hosted-*.

The ops-only integrity-selector follow-up has local 139 PASS/no failures/skips,
5 Worker / 12 web / 9 accessibility checks and actual existing Site version 4 all 97 asset/header regression PASS.
It keeps historical manifests intact and records the explicitly selected proof
hash. Initial missing-CLI setup failure is retained in
evidence/beta2-hosted-checker-regression.json; this is not a release/runtime result.

Published beta.1 remains immutable and affected by the disclosed dependency
advisory. Its native15-check results are functional history, not a vulnerability
clearance. See [the security update](SECURITY_UPDATE_2026-12-05.md). Site version 5 now
links the verified beta.2 replacement; the original release remains unchanged.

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
| Website / dashboard | Locked V2 static export, both themes, interactive fixture/live local graph and jobs, docs/downloads, public token isolation | Complete local/hosted beta.2 |
| Static hosting | Exact97 assets in supported Worker, five headers, per-document script CSP, no-transform, HEAD/304/404/405/308 | Site version 5 actual hosted PASS |
| Packaging / provenance | Actual five beta.2 runtime archives, eight exact-source attestations,238-component SBOM schema and all five native15-check results validated | Published/verified |
| Benchmark harness | 24 deterministic labeled synthetic cases, real Git/path/compiler/optional-container comparisons and raw results | Complete synthetic; no agent-effectiveness claim |

## Latest local correction and exact commands

PR #35's initial macOS source job 145481908092 failed a release-selection denial:
Node canonicalized /var through /private/var but the argv entry guard did not.
A local junction reproduced 5PASS/1FAIL. Canonicalizing both paths fixes actual
CLI execution; denial assertions still test direct and aliased paths.

- node --test scripts/published-release.test.mjs scripts/release.test.mjs:
  10PASS, zero failures/skips, 2936.0894ms.
- pnpm test: 138PASS, zero failures/skips, 102683.1228ms.
- node scripts/web-smoke.mjs: 12PASS with approved fixture.
- node scripts/a11y-smoke.mjs: 9PASS.
- actionlint .github/workflows/published-release.yml: PASS.
- gitleaks all-ref scan: 84commits/16.04MB, no findings.

[Exact regression evidence](evidence/beta2-release-entry-regression.json).
All nine current-head CI checks subsequently passed before normal integration;
failed/superseded runs are retained. Actual release checks remain separate.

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

PR #41 is integrated after nine passing jobs. Complete the runtime fixes' pinned
current-head CI and normal integration. Then publish a separately
verified beta.3 from clean tested master and check all eight assets/provenance,
actual SBOM and five native archives before updating the existing Site. Preserve
beta.1/beta.2 and Site5 evidence. Do not repeat a completed merge or create an
evidence-only follow-up. Current published proof remains beta.2/Site5.
Optional external trials need the outstanding approval/endpoint, not another
security-inbox confirmation. No public announcement or paid provider call is implied.

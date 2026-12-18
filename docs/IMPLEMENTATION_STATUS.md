# Implementation status

## Next.js dependency update

PR #59 pins [Next.js 16.5.3](https://github.com/vercel/next.js/releases/tag/v16.5.3), which includes the December 2026 security fixes. Its pinned Sharp dependency carries a [v1.3.5 license record](evidence/libvips-1.3.5-license-provenance.json) for all ten locked libvips distributions and retains the upstream notice table. The release draft remains bound to its original protected source.

## Website V3 review fixes

[PR #62](https://github.com/DevChiniwala/atlas/pull/62) adds Website V3 and
retains a static export. Review fixes cover GitHub issue-based feedback,
mobile access to the dashboard command palette, visible-session timeline
scaling, candidate labeling and a benchmark label tied to the measured CLI
preflight. The Go API and fixture data are unchanged.

The local static build and TypeScript check passed. The Website V3 browser
smoke passed 54 checks, including feedback, touch and timeline coverage. The
live-ledger web smoke passed 13 offline checks, accessibility smoke passed
nine, and the axe audit found no serious or critical issues across 42 views.
Local publication metadata checks passed for all 17 public routes.
The hosted Site 8 smoke with required headers passed all six checks against
its existing deployment. The V3 hosted profile uses all public V3 routes and
will require a V3 deployment for end-to-end hosted evidence. The beta.5 draft
and `master` remain pinned pending the Apple silicon report.

## Launch integration review on 2026-12-18

The review branch brings together the Website V3 static export, three
dependency updates, the foundation forward-port, ledger concurrency and
dashboard shutdown. Go regressions cover reopened SQLite connections,
write-locked lease timing and cancellation while a verification submission
is being acknowledged. The branch applies schema 5 indexes through
the concurrent migration runner. [Ledger CI](https://github.com/DevChiniwala/atlas/actions/runs/50346429837) ·
[Dashboard CI](https://github.com/DevChiniwala/atlas/actions/runs/50346572583).

The original foundation PR targets an older branch and has failing core
checks. Its tested functional forward-port includes the migration, graph
array response and MCP tools. The lint and formatting overhaul needs
separate review. [Forward-port CI](https://github.com/DevChiniwala/atlas/actions/runs/50338464017).

Beta.5 remains a draft on `d58e85d`. Exact archive qualification reports
passed on Windows x64, both Linux targets and Intel macOS. Apple silicon
qualification is blocked on a Docker run completing within the approved
timeouts. The emulated runner hit the required project-reference typecheck
timeout. [Latest attempt](https://github.com/DevChiniwala/atlas/actions/runs/50338050283).

## Corrective beta preparation

The beta.5 branch adds a draft-only tag workflow and a separate owner-triggered
promotion. Tests cover missing reports, duplicate targets, changed archive bytes,
stale source and executable identity, and skipped Docker or browser checks.
The new candidate package mode is distinct from historical published-package
checks and requires evidence from real Docker execution. See the
[beta release runbook](BETA_RELEASE_RUNBOOK.md#prepare-and-verify-the-replacement-draft).

The site now guides new users through a verified download, offline detection
and then Docker. GitHub is the feedback channel. The beta.4 cleanup warning
stays visible during the version change.

Local verification passed 164 Node tests, the 17 Go packages, Go vet, TypeScript
checking, the static export, 13 web smoke checks, nine accessibility checks and
18 publication checks. Tests for the release gate use synthetic report inputs.
Windows x64 and Ubuntu x64 under WSL2 completed the full native package suite
on development source `f011a292f99e2834e7ff4cf73aabcded40f2e408`. The package
and report hashes were checked locally. Both produced the expected failing
and passing combined fixtures, four Docker regressions, preserved beta.4
upgrade fixtures and a verified dashboard receipt with cancellation.

The tag workflow includes qualification jobs for hosted Linux x64,
Linux ARM64 and Intel macOS. Those jobs and the native Windows x64 check
passed on the beta.5 draft archives. Apple silicon still needs a passing
exact-archive report. The owner approved the beta.5 notes and the beta.4
warning. The
[beta.4 GitHub release](https://github.com/DevChiniwala/atlas/releases/tag/v0.1.0-beta.4)
now shows the warning with its original eight assets intact. Draft preparation
requires protected-branch CI and publication requires all five draft reports.

## Dashboard and verification on 2026-12-16

**Completed in source.** [PR #55](https://github.com/DevChiniwala/atlas/pull/55)
merged at `b3d9762` after [four core jobs](evidence/pr55-ci-verified.json)
and [five native upgrade jobs](evidence/pr55-native-verified.json) passed.
The corrected Windows extraction path passed. A [fresh Windows checkout](evidence/pr55-clean-install.json)
on the same tree passed all 17 recorded commands with cached dependencies.

**Local checks.** The [server regression suite](evidence/job-inputs-local.json)
tests a queued job against changed heads and policy, missing inputs,
cancellation, restart, duplicates and unchanged controls. The server compares
the worker's candidate to the commits it resolved before returning HTTP 202.
A selection mismatch fails the job without a receipt. Browser smoke now
starts a fresh isolated repo with no real approval by default. The approved
CI run must prove a new PASS, read the receipt back and exercise cancellation.

[Dashboard tests](evidence/dashboard-local.json) at `b81d9c6` include 163
passing Node tests. [The final path and layout checks](evidence/dashboard-path-local.json)
at `3eb5ec1` cover 72 live layouts, 50 website checks, 37 Chromium
inspection checks, 13 web and nine accessibility checks, six origin
cases and 32 axe audits. No automated violation or incomplete finding
was reported. These runs cover the real
loopback server, the offline negative control, the sample workspace and
mocked API variations. Receipt filters operate on loaded history. Use
Verification to retrieve a known older ID. The claims list filters expired
entries at render time. A saved receipt never starts checks or stages code.

**Partial and unverified.** The v1 request carries branch names. A change
between the browser review and the server's initial read still needs the
[protocol follow-up](QUALITY_PLAN.md). Current local runs have no Docker
engine. Cross-browser and real approved execution require current CI.
The source changes do not update Site 8 or replace published beta.4.
No authenticated agent trial or OpenCrawl upload is included.

## Windows ZIP extraction on 2026-12-14

[The first native run](https://github.com/DevChiniwala/atlas/actions/runs/49173188579)
on PR #55 passed Linux and macOS on both architectures. Windows stopped
at extraction with exit 128. The first [core run](https://github.com/DevChiniwala/atlas/actions/runs/49173188532)
passed all four jobs. The release package check ran in the default shell
and the upgrade ran in Git Bash.

**Fixed in source.** With the same verified archive, Git Bash's GNU tar
could not list the ZIP and Windows' built-in reader could. Both smoke
scripts now select the system reader explicitly on Windows. They still
verify the archive before extraction. The [local record](evidence/windows-zip-upgrade.json)
distinguishes the failed CI run from the local reproduction, including
the different exit codes.

On `4021e6f` all 18 commands passed. Five development archives matched
their manifests. Git Bash passed 15 Windows package checks and the
beta.4 rehearsal. The Linux x64 package passed offline installation,
doctor, a byte-for-byte text demo comparison and the upgrade in WSL.
The 158 Node tests, 47 website checks, 12 web checks, nine accessibility
checks and actionlint passed. This local evidence does not cover hosted
native runners on the revised source. Keep the native CI requirement.

## Mobile footer on 2026-12-14

On `4ce82bd` both static builds and their publication checks passed.
The [local test record](evidence/footer-local.json) covers 47 website
checks, 12 web checks, nine accessibility checks and 32 automated axe
samples. The footer touch targets now have a 44px minimum in both
dimensions. Reproduce with `node scripts/website-v2-smoke.mjs` after the
static build. This source change has not been deployed to Site 8.

## Policy setup and upgrades on 2026-12-14

**Integrated dashboard.** [PR #54](https://github.com/DevChiniwala/atlas/pull/54) merged normally at
`fda2b1f46602f86a5aeb591121f3b7ac48eb1e04` on 2026-12-14 IST.
The [reviewed merge evidence](evidence/pr54-ci-verified.json) covers tree
`8f139a74b91b75a09c881f5826e0e1786f89bea5`, four jobs and five verified archive
digests. Linux, Windows, macOS and security passed. The browser suite includes
35 dashboard assertions apiece on Chromium, Firefox and WebKit, six origin
cases, 41 website checks, 12 live-server checks and nine accessibility checks.
The origin flow includes the reconnect that timed out on the preceding
master run. All four [post-merge checks](https://github.com/DevChiniwala/atlas/actions/runs/49170348943) passed.

**Implemented in source.** `config explain` and `config validate` inspect
the existing policy and approval without creating or migrating a ledger.
Reinitialization reports the real approval state. Approval can now require
the exact reviewed hash with `--expect`. An invalid or stale request is
refused before a writable open. The diagnostic and doctor restrict Docker
queries to a local Linux engine. Setup success leaves the candidate
unverified. The HTTP and MCP interfaces are unchanged.

The [compiled CLI walkthrough](evidence/policy-setup.json) used 12 commands,
six schema-checked reports and a fresh project with an intentionally
unsupported Docker endpoint. No ref changed. The [compact demo](evidence/demo-short.txt)
renders actual Git and compiler findings without logs or full paths. JSON
remains the default. The dashboard and docs link to the setup guide.

**Upgrade evidence.** The optional `pnpm test:upgrade` harness checked the
published beta.4 Windows and Linux x64 archives against their retained digests. It generated
a NOT_VERIFIED receipt and used a copy of the schema 4 fixture database.
All three previews left every row unchanged. The first apply removed one
old event and one unreferenced fact, retained seven protected records and
appended one audit record. The next apply removed nothing. A misindexed
receipt and an altered receipt failed lookup. Neither could move staging.
No beta.4 cleanup command was executed.

The [legacy tests](../internal/ledger/upgrade_test.go) load the original
schema 1 and 2 definitions, preserve approvals, event ordering, task and
claim state and exercise a failed migration followed by rollback and retry.
The [schema 3 test](../internal/ledger/ledger_test.go) preserves historical
graph rows without inventing commit or analyzer provenance.

**Verified locally.** The 30-command run on `8a977b4` passed, including 157 Node tests,
17 uncached Go race-test packages and both static builds. See [commands and output hashes](evidence/policy-local.json).
The [follow-up check](evidence/native-upgrade-local.json) exercises the
PR-only archive transfer on `0707a15`. It passed 158 Node tests, 12 web
checks, nine accessibility checks, typechecking, formatting and actionlint.
[Independent fresh clone](evidence/pr54-clean-install.json) refers to the
preceding dashboard revision `d536a64`. It used the frozen dependency cache.
[Setup and approval semantics](PROTOCOL.md#diagnose-and-approve-a-policy).

**Remaining.** The Windows and WSL checks used genuine earlier binaries with a
synthetic, deliberately incomplete policy. It cannot establish a live
provider session or a new public release. The new source has no published
packages. Keep the beta.4 cleanup warning and [release gates](BETA_RELEASE_RUNBOOK.md)
until a replacement passes. The opt-in server-side candidate binding and
smaller history responses in the [quality plan](QUALITY_PLAN.md) remain open.

## Dashboard review on 2026-12-13

**Integrated.** [PR #53](https://github.com/DevChiniwala/atlas/pull/53)
merged at `fc3546c` with the [tested tree and five matching archives](evidence/pr53-ci-verified.json).
The [master run](https://github.com/DevChiniwala/atlas/actions/runs/49096485072)
passed security, Windows and macOS. Linux timed out in the fragment reconnect
check after disconnect. The exact timeout did not reproduce locally. A new
regression failed on the earlier flow because it reloaded the document.
Connection changes now remount only the workspace, scrub the fragment and
clear the old projection before the new response. The regression also
covers a delayed state reply and blocked session storage.

**Implemented in source.** Inspect a committed pair, filter diagnostics,
carry both names and commits into review, check policy and approve one job.
A detected pre-submit change clears consent. The client compares returned
receipt inputs and policy with reviewed values in the active review. Job
polling can resume across a reload without resubmission. Saved receipt
lookup, links and export work independently of the job lifetime.

The graph groups contracts by recorded session with one to three columns,
a keyboard table, scoped filters and dependency navigation across pages.
Browser tests use 75 sessions and contracts, changed policy and refs,
rate limiting, missing jobs, a malformed PASS, partial query errors and
expired authorization. Periodic state and graph reads pause when hidden.

**Local evidence.** All 25 commands on `311158b` passed. This includes
two static exports, 152 Node tests, 17 Go packages with race checks (cached),
vet, 35 dashboard inspection checks, six origin scenarios, 41 website checks,
12 web and nine accessibility checks. Axe reported no violations or incomplete
items across 32 route and theme combinations. The no-image demo reported
CONTRACT_BREAK and NO_DETECTED_CONFLICT with two NOT_VERIFIED receipts.
A separate
`go test -race -count=1 ./...` passed all 17 packages uncached. A private
Playwright probe found zero violations or incomplete items across 14 expanded
dashboard states. Three mock sessions completed 40 reconnects each.
The [run record](evidence/quality-ui-local.json) preserves the earlier failed
timeout test, its correction, the graph import error and the successful rerun.
A discovery timeout sends no board call. A timeout after sending leaves
delivery uncertain. Tests use loopback mocks. No external write occurred.

**Public check.** [Site 8](WEBSITE_DEPLOYMENT.md) superseded Site 7. All
100 assets, five headers, 12 public routes, both themes and fixture isolation
passed. The published interface still uses the direct terminal and links
beta.4. The newer dashboard and Product Lab are source changes. **Avoid
`atlas prune` on beta.4, even with `--dry-run`.**

**At this revision** v1 job submission accepted refs and resolved them asynchronously.
A client recheck cannot close the race. Reload restores the running ID,
without restoring the full previous review. Graph paging does not reduce
the size of state or graph responses. Automated checks do not certify
accessibility. See the [quality plan](QUALITY_PLAN.md) for measured costs,
proposed acceptance tests and the next beta.

## Receipt correctness on 2026-12-13

**Integrated.** [PR #52](https://github.com/DevChiniwala/atlas/pull/52) merged normally
at `abac388` with the [tested tree and five matching archives](evidence/pr52-ci-verified.json).
The Linux run includes 24 synthetic cases and four required Docker regressions.
[Master validation](https://github.com/DevChiniwala/atlas/actions/runs/49069291197).
The public beta.4 and hosted Site remain on separate versions.

**Fixed in source.** The [failure and rerun log](evidence/receipt-regressions.json)
shows three inconsistencies. Lookup displayed altered content, the dashboard
summary accepted rows rejected by the detail API, and staging could select a
valid synthetic receipt through the wrong ledger key. All now check both ID
and digest. The staging test also accepts its correct control. Receipt lookup
opens SQLite read-only. State reads one transaction and fails without sending
partial results if any displayed receipt is damaged.

The graph coverage query now verifies each matching PASS as well. Its regression
failed on d754e3c before that change. A fixed legacy-format digest confirms older
receipt content stays readable while landing requires the current execution proof.

**Verified locally.** [Commands and hashes on 9fc2bf8](evidence/receipt-local.json).
All 23 matrix commands passed, including Go and race tests in 17 packages
(10 cached in each), vet, 150 Node tests, 12 web smoke and nine accessibility
checks. On this pre-redesign build axe reports no violations, four samples
with incomplete items and six missing that field. The three additional local
smokes passed 7 MCP, 9 mock context and 16 mock board assertions. Five affected
packages also passed an uncached race run prior to the graph change. The [API benchmark](BENCHMARKS.md#dashboard-read-cost)
measures the existing v1 response sizes using synthetic history. The local
Docker engine and real provider workflows remain unverified here.

## Quality review on 2026-12-12

**Integrated website source.** #51 merged normally at 0195731. The [review
record](evidence/pr51-ci-verified.json) matches all five archive digests and the
actual master tree. [Protected master run](https://github.com/DevChiniwala/atlas/actions/runs/48999482788).
Site 7 was a separate deployment from beta.4. Avoid `atlas prune` on
beta.4, including `--dry-run`.

**Local source checks.** [23 commands on clean 47df2f4](evidence/quality-core-local.json)
passed. Go tests and race each covered 16 packages (five cached). Vet, 150
Node tests, static export, formatting, 19 Chromium dashboard checks, six
origin cases, 37 website checks, 12 web smoke checks, nine accessibility
checks and workflow lint passed. Axe reported zero violations over 32 samples.
Four samples had recorded incomplete items and six lacked an incomplete
field. The no-image demo returned CONTRACT_BREAK and NO_DETECTED_CONFLICT
with NOT_VERIFIED receipts. No current local Docker result is inferred.

**Git and CLI.** [Snapshot timings and commands](BENCHMARKS.md#snapshot-reader)
show an unchanged normalized report for the 128-file scenario. Uncached
`go test -count=1 ./internal/gitops ./internal/conflicts ./internal/verification ./internal/sandbox`
covered bounded frames, repeated blobs, binary content, SHA-1/SHA-256, rejected
paths and cancellation. The terminal view preserves JSON defaults and exit
codes. Branch inspection now distinguishes `fix` from `team/fix`. A separate
local probe exercised `doctor --text`, both preflights and both no-image
verification/receipt round trips, including TS2339 at the affected consumer.

Source changes make event retention preview-first and preserve the landing
journal. New regressions failed against the earlier implementation. The
isolated rerun preserved all seven rows in preview, rejected missing day values
and removed just the old tool event on explicit apply. A failed audit write
rolled back both deletion counts. See [retention](PROTOCOL.md#local-retention).

Passed `go test -count=1 ./internal/ledger ./cmd/atlas -run 'TestPrune|TestConsentOptionsDoNotCrossCommands' -v`
and `go test -race -count=1 ./internal/ledger ./cmd/atlas ./internal/api ./internal/coordination ./internal/agents ./internal/graph`.
The latter includes read-only WAL, special path and schema tests. These source
checks do not change the previously published beta.4 binary.

## Source review on 2026-12-12

- GitHub marks #48, #49 and #50 merged. The protected merge 9a03b05 matches the
  [reviewed CI tree](evidence/pr50-ci-verified.json). All four required checks
  passed on 3c8f0c3. The root cause of the earlier incomplete rename-field
  benchmark in run 48857640974 remains unknown. CI now retains attempt evidence.
- #51 adds a simulated Product Lab. The review reproduced live API requests
  on two sample receipt routes. Sample links now leave the saved session
  untouched, make no live requests and open the requested sample. Mobile
  navigation exposes all six sections. See [clean local checks](evidence/pr51-local.json).
- The public beta and hosted site below remain at their original revisions.
  The optional form is disabled by default. No public collection is enabled.
- #28 and #30 closed as incompatible with the pinned Node and TypeScript
  runtime. Private backups protect 11 unfinished files and the unpublished
  Claude worktree remains separate. Prune only verified merged refs.

Updated 2026-12-11. [Exact earlier records](evidence/pre-beta4-publication-archives.json)
retain commands, failures and dated pending states. Completed means the stated
scope has evidence, not arbitrary-project safety.

## Completed release and website

Beta.4 is published from 619f3e4b1af4c2a54436762e45ef31fa49777da2, release 478091674, at
2026-12-11T11:43:58Z. PR #46 merged normally after all four current-head checks;
tested and integrated tree 88962386e9868732ac6e6c2ab3f3a877be1549c6 match.
Automatic master 48769168827 passes all four required jobs. Annotated tag
669f7b92719cdfafb717eb670b738699aebe2b89 points to that exact source.
[Preparation CI](evidence/pr46-ci-verified.json), [master CI](evidence/pr46-master-ci-final.json).

Tag workflow 48770868495 passes all five source/platform/security/publisher jobs.
All eight actual anonymous downloads, sizes/digests/checksums and exact repo/
workflow/tag/source attestations pass with self-hosted runners denied. The actual
published SBOM contains 238 components and passes structural CycloneDX 1.6 schema;
format annotations are not asserted. The local Windows inventory's 237 components
is a different scope. [Release](evidence/beta4-release-verification.json),
[tag CI](evidence/beta4-release-ci-final.json).

Native run 48776395204 passes all five actual published archives, 15 logical
checks/14 commands each, including both linked version spellings. Original ZIP/
report digests, clean source/script and job timing are verified. These are static
and mock checks, separate from real Linux CI Docker execution and live providers.
[Native proof](evidence/beta4-native-published-five.json).

[Site 8](evidence/site8-hosted.json) superseded this deployment.
Historical Site 7 succeeded at 2026-12-11T16:07:24.528003+00:00, from
separate source 216d4a33b80430aa76890f721021e4f6f686c316. It links verified beta.4 packages. Actual
anonymous hosted checks pass all 97 byte hashes/five headers, HTTP controls,
12 public routes, both themes at 320–3840px, mobile navigation, five download
links and six fixture dashboard tabs. Normal CSP/page errors and API requests
are zero; an unapproved inline script is blocked. Existing identity/public
audience/design/builder are preserved. Only static output/notices are hosted.
[Deployment](evidence/beta4-site-deployment.json),
[browser](evidence/beta4-hosted-smoke.json), [integrity](evidence/beta4-hosted-integrity.json).

## Completed source fixes

PR 44 merged0df94bb normally after all 9 relevant jobs and verified five native
artifact bindings; post-master 48722928528 all 4 PASS. Original24–27 are merged.
PR 45 merged102405f normally; actual tree 1b3ed232 matches tested0e0128f.
All4 final-head jobs in48754184250 pass. Four ZIP digests/10 phase reports verify
source/hash/freshness; all 24 synthetic Docker expectations, five demo modes with
individual PASS/combined FAIL and PASS, and four required Docker regressions pass.
Three mocked-API browsers pass19 checks each; web 12/a11y 9/site 30/axe 32 have zero
selected-case violations. Incomplete findings remain; this is not certification.
[Final public integration proof](https://github.com/DevChiniwala/atlas/pull/45#issuecomment-7616696854).
PRs #29, #31, #39 and #40 merged. PRs #28 and #30 later closed without a merge.

Real source fixes cover init aliases, repeated-clock task events, rollback,
correct task exits and API query-log privacy. Root-relative handles reject
observed aliases; they are not same-privilege filesystem transactions. Existing
policy content is preserved; task completion remains advisory. React/DOM19.3.1
actually render together; Playwright 1.65.2 and Node 22 typings have scoped evidence.
TypeScript 6.0.3 is retained. Exact [17 local commands](evidence/product-review-local.json),
[task/privacy](evidence/infrastructure-regressions.json),
[init](evidence/init-alias-regression.json), [dependencies](evidence/dependency-review.json),
[diagrams](evidence/readme-diagrams-local.json) and [82 links](evidence/product-review-links.json)
are source/time bound; they are not a beta.4 release result.


Fresh anonymous clone/build proof passes all 16 commands at exact 619f3e4, with
offline conflict/control and five clean packages. [Proof](evidence/beta4-clean-source-build.json).
Earlier 22-command Windows candidate checks remain scoped: race 16 packages/220
pass records, four explicit no-image skips, Node 140, vet/both versions, build,
web 12/a11y 9, actionlint and native Windows. Linux tag CI supplies real approved
Docker evidence separately. [Candidate](evidence/beta4-candidate-local.json).

## Partially completed

The Product Lab source merged in #51. The optional signup feature remains
disabled. Its local smoke used temporary SQLite, a simulated D1 interface and synthetic
addresses. Hosted D1 storage, delivery and abuse controls remain untested.

## Blocked and unverified

- Closed PRs #28 and #30 document the Node 26 and TypeScript 7 compatibility gaps.
- Authenticated Claude/Codex calls await cost approval; real OpenCrawl awaits an
  endpoint. Local mocks/auth status do not establish interoperability.
- Local container checks without an approved image skip honestly; missing
  required execution is NOT_VERIFIED with no host fallback.
- SQLite/claims/hooks remain advisory; arbitrary-language/config analysis,
  cross-machine coordination and real-agent productivity are not proven.
- No independent security/accessibility certification or absence-of-all-bugs
  claim. Beta.1's disclosed advisory remains; prior assets/proof stay immutable.

The owner confirmed security-inbox monitoring. No paid calls, remote history,
board writes, billing/global-agent changes or announcements occurred.

## Next action

Check current CI for the approved dashboard job and browser suites.
Review the corrective beta source and replacement release evidence separately.
The five PR #55 upgrades apply to its tested source tree.
Keep the beta.4 warning visible until the new distribution is verified.
See [quality priorities](QUALITY_PLAN.md).

## Promotion local checks — 2026-12-11

All 16 commands passed at clean 495f72564259821c40978d5ca733e678208de733: Go race (16 packages),
vet/build, Node 140, formatting/static export, offline conflict/control demo,
web 12/a11y 9, publication metadata, all three workflow files and clean/diff checks.
The static demo used no image and remained NOT_VERIFIED. Browser job checks used
the existing recorded approved fixture, not current-image execution evidence.
[Exact commands and output hashes](evidence/beta4-promotion-local.json).
The later documentation commit needs its own final-head protected CI; check the
promotion PR's state before repeating integration. Tags and Site 7 stay immutable.

## Combined review checks — 2026-12-12

All 20 recorded commands passed at clean afb7234: Go race across16 packages,
vet, Node140, formatting/static build, static conflict/control, Chromium
dashboard19, homepage32 (including actual Geist loading/application), web12,
a11y9, axe32 selected states with zero violations, publication metadata and
strict-CSP Worker checks. Existing local approved browser fixture tests job
lifecycle only; static demo remains NOT_VERIFIED without an image. Current
protected CI must supply its own Docker/multi-browser proof.

All16 SVGs passed XML/accessibility-title/text-bounds checks and local browser
renders, with63 existing README paths. The benchmark plate matches its dated
Nov27 synthetic evidence; it is not a current speed or real-agent result.
Standalone SVG screenshot capture timed out; the successful render uses HTML
embedding, matching README presentation. One private test cleanup allowlist
omission was corrected after preserving all successful reports.
[Exact commands, output hashes and scope](evidence/pr48-49-local.json).

## Scanner control correction — 2026-12-12

PR50 initial security job48856274645 failed because a random hexadecimal
synthetic key fell below the pinned generic rule entropy3.5. Reproduced the exact
missing generic-api-key assertion with controlled randomness, then fixed the
generator using distinct-character base62 permutations. Both scanner detection
assertions, same-line SHA exception and redaction check stay intact; rules are
unchanged. Focused beforeFAIL/afterPASS and normal scanner controls pass with
gitleaks8.30.1. [Evidence](evidence/security-control-entropy.json).
The updated PR50 head needs fresh protected CI; old failed security is retained.

### Product Lab preview and optional waitlist

The landing page and guided demo share a labeled simulated walkthrough,
with interactive branch evidence and links to matching sample receipts.
The sample dashboard adds workspace shortcuts, evidence filters, and
a policy sandbox that cannot change real policies or verification results.
The [optional website waitlist](WEBSITE_WAITLIST.md) requires an explicit
build flag, target origin, and D1 binding. It is off by default.

Local review: both Next.js static builds succeeded; the Product Lab browser
smoke passed 37 checks and the waitlist browser smoke passed five with
temporary SQLite. The source change does not deploy a Site, enable public
signups, or send email.

## Foundation fixes under review

The local forward-port of PR #61 returns empty graph collections as JSON
arrays and adds the schema 5 ledger indexes with an atomic migration. The
migration tests preserve receipts, events, and approvals and verify a
consistent schema 4 backup. The stdio MCP adapter adds diagnostics, graph
and branch inspection, receipt lookup, and advisory task operations.
Graph and inspection are marked as potentially mutating because the CLI
can initialize or migrate the ledger.

The full Go and Node suites and the nine-check real stdio smoke passed
locally. The forward-port stays on a local review branch. The lint and
formatting changes still require review.

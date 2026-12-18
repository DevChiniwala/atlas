# ATLAS coordination handoff

## Local dashboard and verification on 2026-12-16

**Start here.** The public downloads still contain beta.4. Avoid `atlas prune`
on that build, including `--dry-run`. The protected source contains the
retention and receipt corrections. Public releases and Site 8 are separate.

[PR #55](https://github.com/DevChiniwala/atlas/pull/55) merged at
`b3d9762fd606e7d45a922d73df2709108cb99901`. The
[clean checkout](docs/evidence/pr55-clean-install.json), [core jobs](docs/evidence/pr55-ci-verified.json)
and [five native upgrades](docs/evidence/pr55-native-verified.json) cover the
same tree. Those upgrades tested old packages against corrected source.

Continue from `codex/atlas-job-inputs-dec15` in the independent
`D:/OpenSource/repositories/atlas-first-run-dec15` checkout until merged.
After merging, use a new branch based on protected master. Keep the v1
request format and single active job. The worker refuses changed input
identities or a changed policy before entering verification. Client-side
review can still go stale **before** the server accepts a job.

For local use, build the CLI and web export, then run `atlas open` for the
chosen project. The private link belongs only on loopback. The sample
workspace remains available offline. See the [dashboard guide](docs/LOCAL_DASHBOARD.md) and
[current browser commands](docs/WEBSITE_DEPLOYMENT.md#local-verification-fixture)
and keep the original evidence files intact. Do not infer authorization
to publish, deploy, call providers or share live ledger data.

## First run and upgrade review on 2026-12-14

**Earlier checkpoint.** [Site 8](docs/WEBSITE_DEPLOYMENT.md) still links the
public beta.4 binaries. **Do not use `atlas prune` on beta.4, including
`--dry-run`.** The published build lacks preview-first retention and receipt
integrity fixes. Build from reviewed source to exercise these changes.

[PR #54](https://github.com/DevChiniwala/atlas/pull/54) merged normally at
`fda2b1f46602f86a5aeb591121f3b7ac48eb1e04` on 2026-12-14 IST.
The [reviewed merge evidence](docs/evidence/pr54-ci-verified.json) covers tree
`8f139a74b91b75a09c881f5826e0e1786f89bea5`, four jobs and five verified archive
digests. Linux, Windows, macOS and security passed. The browser suite includes
35 dashboard assertions apiece on Chromium, Firefox and WebKit, six origin
cases, 41 website checks, 12 live-server checks and nine accessibility checks.
The origin flow includes the reconnect that timed out on the preceding
master run. All four [post-merge checks](https://github.com/DevChiniwala/atlas/actions/runs/49170348943) passed.

The setup and upgrade work used `codex/atlas-policy-readiness-dec13` in
`D:/OpenSource/repositories/atlas-quality-check-dec13`, an independent
clone. It was aligned with the protected dashboard merge at `8a977b4`.
The [local run](docs/evidence/policy-local.json), [upgrade procedure](docs/BETA_RELEASE_RUNBOOK.md#rehearse-an-upgrade-from-beta4)
and [priorities](docs/QUALITY_PLAN.md) describe the evidence and remaining work.
Check the current GitHub head before repeating any review. A normal PR merge
does not publish binaries, change the live site or authorize external trials.

## Quality review on 2026-12-13

[Site 8](docs/WEBSITE_DEPLOYMENT.md) serves the direct terminal and fixture
dashboard. It links beta.4. **Avoid `atlas prune` on that binary, even with
`--dry-run`.** Preview-first retention and receipt integrity fixes are in
source. Recheck with corrected source if a receipt's integrity is in doubt.

PR #52 merged at `abac38871f03d5f33c9d75eae68f519736a993d8`.
PR #53 merged at `fc3546cd119933c676483120efa2349da05de22a`.
The latter matches tested tree `082541e950631d6674416ad56ca73a89a896e1f4`.
[PR evidence](docs/evidence/pr53-ci-verified.json) · [Master run](https://github.com/DevChiniwala/atlas/actions/runs/49096485072).
The PR checks passed. The Linux master browser step timed out during
reconnection. Preserve the [failure](docs/evidence/quality-ui-local.json)
as historical evidence. PR #54 includes the passing regression.

Use the [quality plan](docs/QUALITY_PLAN.md) for the next corrective beta.
Keep v1 requests unchanged. A browser can detect drift before and after
submission but cannot pin the server's later branch resolution. A passing
result identifies its own inputs. No new tag or deployment is included.

## Review batch — 2026-12-12

PR #50 integrated #48 and #49 by normal merge at
9a03b0513efd15ee129573143e353a7c6a1d4a72. Its tree matches the synthetic
merge tested by [run 48861312743](docs/evidence/pr50-ci-verified.json).
All five archives passed digest and source checks. GitHub marks all three
PRs merged. [Post-merge run](https://github.com/DevChiniwala/atlas/actions/runs/48969381955).

PR #51 merged normally at 01957319dbf34229b1e5c2c12f2e6e2397d0f7b0
after a fix for the old dashboard label, sample isolation and mobile navigation.
[PR evidence](docs/evidence/pr51-ci-verified.json) covers the tested tree
063eab4ee6b9ca736eaf31de141d051a8781e910. The protected master merge has
that exact tree. [Master run](https://github.com/DevChiniwala/atlas/actions/runs/48999482788).
The waitlist remains disabled. No Site deployment or package release is part
of this review. **Avoid prune on the published beta.4, even with --dry-run.**

PR28 (Node26 definitions against supported Node22) and PR30 (incompatible TS7
Compiler API) are closed with reasons, not merged. Dependabot major exclusions
retain patch/minor proposals and require explicit runtime/API major migrations.

All 11 unfinished files in original master and beta-release-dec04 were preserved
in byte-verified private backups and named local stashes. Restore instructions
and exact OIDs: D:/OpenSource/reviews/atlas-pr-cleanup-2026-12-12/RESTORE-WIP.md.
No unfinished payload was pushed. Claude foundation-wave-a remains clean and
unpublished at 1bcdf8a. Keep earlier remote branches unless the owner explicitly requests their
removal after an archive and exact head checks. No force update or protection bypass.

Read ATLAS_MASTER_BUILD_PROMPT.md and AGENTS.md first.
[Exact pre-publication records](docs/evidence/pre-beta4-publication-archives.json)
retain earlier pending states; do not repeat completed merges/tags/dispatches/deployments.

## Current release and website

Beta.4 is published from 619f3e4b1af4c2a54436762e45ef31fa49777da2, release 478091674, at
2026-12-11T11:43:58Z. PR #46 merged normally after all four current-head checks;
tested and integrated tree 88962386e9868732ac6e6c2ab3f3a877be1549c6 match.
Automatic master 48769168827 passes all four required jobs. Annotated tag
669f7b92719cdfafb717eb670b738699aebe2b89 points to that exact source.
[Preparation CI](docs/evidence/pr46-ci-verified.json), [master CI](docs/evidence/pr46-master-ci-final.json).

Tag workflow 48770868495 passes all five source/platform/security/publisher jobs.
All eight actual anonymous downloads, sizes/digests/checksums and exact repo/
workflow/tag/source attestations pass with self-hosted runners denied. The actual
published SBOM contains 238 components and passes structural CycloneDX 1.6 schema;
format annotations are not asserted. The local Windows inventory's 237 components
is a different scope. [Release](docs/evidence/beta4-release-verification.json),
[tag CI](docs/evidence/beta4-release-ci-final.json).

Native run 48776395204 passes all five actual published archives, 15 logical
checks/14 commands each, including both linked version spellings. Original ZIP/
report digests, clean source/script and job timing are verified. These are static
and mock checks, separate from real Linux CI Docker execution and live providers.
[Native proof](docs/evidence/beta4-native-published-five.json).

[Site 8](docs/evidence/site8-hosted.json) superseded this deployment.
Historical Site 7 succeeded at 2026-12-11T16:07:24.528003+00:00, from
separate source 216d4a33b80430aa76890f721021e4f6f686c316. It links verified beta.4 packages. Actual
anonymous hosted checks pass all 97 byte hashes/five headers, HTTP controls,
12 public routes, both themes at 320–3840px, mobile navigation, five download
links and six fixture dashboard tabs. Normal CSP/page errors and API requests
are zero; an unapproved inline script is blocked. Existing identity/public
audience/design/builder are preserved. Only static output/notices are hosted.
[Deployment](docs/evidence/beta4-site-deployment.json),
[browser](docs/evidence/beta4-hosted-smoke.json), [integrity](docs/evidence/beta4-hosted-integrity.json).

Prior beta.1/beta.2/beta.3 assets and Site proofs remain immutable. Beta.1 retains
its [dependency advisory](docs/SECURITY_UPDATE_2026-12-05.md).

## Codex completed work

- 2026-12-18. Reviewed seven launch PRs. Website V3 and the three dependency
  updates passed their individual core checks. The original foundation PR
  targets an older branch. The integration branch includes the functional
  forward-port and applies its version 5 indexes under the same SQLite
  migration lock as the previous schema steps. See [PR #61](https://github.com/DevChiniwala/atlas/pull/61)
  and [forward-port CI](https://github.com/DevChiniwala/atlas/actions/runs/50338464017).
- 2026-12-18. Added regression tests and corrected ledger connection settings,
  intent clock ordering and dashboard shutdown admission. Each job is
  tracked from reservation through cancellation cleanup. Verify the exact
  CI revisions before merging. [PR #63 CI](https://github.com/DevChiniwala/atlas/actions/runs/50346429837) ·
  [PR #64 CI](https://github.com/DevChiniwala/atlas/actions/runs/50346572583).
- Keep the beta.5 draft on protected source `d58e85d` until the owner
  chooses the release sequence. Four exact-archive platform reports passed.
  Apple silicon remains outstanding after the emulated Docker runner
  exceeded the required check deadline. A change to protected source
  requires drafting the new revision and collecting five new reports.

- Website V3 in [PR #62](https://github.com/DevChiniwala/atlas/pull/62)
  preserves the legacy Site 8 smoke profile and checks all V3 public routes
  in its current profile. Teams and Open Source use the GitHub first-run issue
  form. The dashboard command palette has a touch launcher, and a stationary
  pointer cannot interrupt keyboard selection while results scroll. The Runs
  timeline scales across the sessions it displays. The unpublished footer
  labels the beta candidate, and the benchmark copy names the measured CLI
  preflight. The beta.5 draft and protected `master` stay pinned for Apple
  silicon qualification.

- The beta.5 branch introduces a separate promotion step and checks for
  five platform reports, archive identity and build attestations. The
  package-first quickstart links to GitHub feedback and guides users through
  the offline conflict demo before Docker. See [the release runbook](docs/BETA_RELEASE_RUNBOOK.md).
  Windows x64 and Ubuntu x64 under WSL2 completed the native Docker,
  upgrade and dashboard suites on development source `f011a29`. Hosted
  Linux x64, Linux ARM64 and Intel macOS qualification now follows draft
  preparation in the tag workflow. Windows x64 and Apple silicon need
  native hosts for final qualification. The owner approved the beta.5 notes,
  and the beta.4 GitHub release now carries the prune warning. One qualifying
  report per final archive remains necessary before publication.

- 2026-12-16. Added a responsive overview, receipt search by ID, branch,
  commit and verdict, a two-input tree diagram, an empty-ledger path to
  inspection and direct receipt review. Runs shows the active leases
  behind the overview count. The selected view survives refresh. Sample
  links stay offline even with a saved local session.
- 2026-12-16. Added [server admission tests](internal/api/admission_test.go)
  and immutable input checks before the verifier. Local browser tests use
  disposable repositories. The approved CI path checks a fresh job against
  its recorded receipt and cancels a separately approved second job.
  [API checks](docs/evidence/job-inputs-local.json) and
  [dashboard checks](docs/evidence/dashboard-local.json) have separate
  source revisions. Neither local run used Docker.

- 2026-12-14. [PR #55](https://github.com/DevChiniwala/atlas/pull/55)
  initially passed four core jobs and four native upgrades. The
  [Windows job](https://github.com/DevChiniwala/atlas/actions/runs/49173188579/job/151268541803)
  failed at archive extraction. Both package checks now select the Windows
  ZIP reader even when Git Bash puts GNU tar first. The [local rerun](docs/evidence/windows-zip-upgrade.json)
  on `4021e6f` covers the Windows and Linux x64 upgrades, five development
  archives, the Windows package and the compact Linux demo. Check all nine
  current PR jobs and their recorded source before merging.

- 2026-12-14. Reproduced a 12px-high footer link at 320px. Raised all
  three link targets to at least 44 by 44 CSS pixels and checked both
  themes at 12 widths. [Browser and export checks](docs/evidence/footer-local.json)
  cover the local build and a reserved-domain publication preview. Site 8
  was unchanged.

- 2026-12-14. Verified PR #54's five artifacts, tested merge and protected
  merge tree. A separate [anonymous clone](docs/evidence/pr54-clean-install.json)
  passed both doctor views, no-image demo, static build and typecheck.
- Added an [opt-in text demo](docs/evidence/demo-short.txt), [policy diagnostic](docs/evidence/policy-setup.json)
  and optional hash-bound approval. Covered stale consent, malformed policy,
  missing and changed images, remote context refusal and inaccessible state.
- Ran beta.4 Windows and Linux x64 archives against disposable ledgers.
  Added schema 1–3 preservation and rollback tests alongside the schema 4
  rehearsal. The 30-command run on `8a977b4` passed, including 157 Node tests,
  17 uncached Go race-test packages and both static builds. The [local record](docs/evidence/policy-local.json)
  distinguishes mocked and real inputs. [Native rehearsal](docs/evidence/native-upgrade-local.json)
  checks the separate CI wiring on `0707a15`. The last rerun passed 158 Node tests,
  12 web checks and nine accessibility checks. No provider call or deployment occurred.


- 2026-12-13. Verified #53's expected parents and merged tree. The
  [local evidence](docs/evidence/quality-ui-local.json) for this follow-up
  is separate from CI on #53. Retained the failed board timeout result and
  corrected its loopback fixture without changing the sender.
- Confirmed that a new fragment after disconnect reloaded the document.
  Switched credentials in place and reset the workspace, with a held response
  test that requires the previous repository to disappear. The original
  Linux timeout was intermittent and did not recur in local attempts.
- Connected preflight to explicit single-use verification. Added branch and
  policy drift warnings, recovery without resubmission, diagnostic filters,
  exact receipt navigation and export. Graph cards reflow by session, with
  a keyboard table and cross-page dependency links.
- Matched Site 8 to the saved Site and website source. Rebuilt the Worker
  from Git bytes, checked all 100 assets and kept the direct-terminal
  profile separate from the next Product Lab deployment. See [browser](docs/evidence/site8-hosted.json)
  and [integrity](docs/evidence/site8-integrity.json). Waitlist stays off.

- 2026-12-13. PR #52 merged normally at `abac388`. Its [five archives](docs/evidence/pr52-ci-verified.json)
  matched the tested tree. The [master run](https://github.com/DevChiniwala/atlas/actions/runs/49069291197)
  is a separate source check. The published beta.4 binary still needs the prune warning.
- [Receipt regression evidence](docs/evidence/receipt-regressions.json) covers the original
  failures and corrected reads, a wrong-key staging refusal in a temporary repo
  and a passing control. The coverage path also rejects an altered PASS. A fixed
  8a549ba digest tests the older wire format. ID and digest must agree wherever a stored receipt
  is read. [Local checks](docs/evidence/receipt-local.json) use the pre-redesign UI.
  Keep dashboard changes separate so both changes can be reviewed independently.
- [Dashboard measurements](docs/BENCHMARKS.md#dashboard-read-cost) quantify repeated data in
  v1. No provider call, release, Site change or waitlist activation occurred.

- Matched #51 to its exact parent commits and all five GitHub archive digests.
  The Linux Docker scenarios and all 24 benchmark cases passed. The local
  dashboard tests with simulated responses passed in three CI browsers.
- Bounded batch Git reads verify sizes and object IDs, including binary and
  repeated content. On one Windows host, the same 128-path fixture had
  [median preflight times](docs/BENCHMARKS.md#snapshot-reader) of 28.97 s and
  6.18 s. The report hash matched after removing the temporary repo location.
- The optional `--text` view covers doctor, preflight, verification and receipt
  lookup. `inspect` now matches exact local branches.
  [Clean 47df2f4 checks](docs/evidence/quality-core-local.json) include the Go
  suite, race, vet, 150 Node tests, static export and browser regressions.
  The local demo used no image. Both receipts stayed NOT_VERIFIED.

- Retention review on 2026-12-12 reproduced three deletions from seven synthetic
  records with the old dry-run option, including two journal records. Patched
  preview, explicit apply, audit rollback and command flag validation. Eight
  targeted tests and uncached race tests for six affected packages passed.
  Preflight and preview open existing state without creating or migrating it.
  The published beta.4 executable still has the earlier behavior.

- Reviewed #51 at 7c11e4b. Reproduced the live workspace appearing instead
  of a requested sample receipt. Fixed sample routing in 6beb913 and verified
  four routes with zero API calls while preserving an existing local session.
  All six navigation buttons fit on phones. The shared browser checks cover
  the real disclosure and named navigation, disconnection, token removal,
  fragment-only reconnection and a deliberate return to the live workspace.
- Tested 150 Node cases, Go tests and race tests across 16 packages, vet,
  both builds, five temporary SQLite waitlist checks, 37 website checks,
  19 Chromium inspections, 12 web checks, nine accessibility checks and
  32 axe samples. Four samples had incomplete checks. No violations were
  reported. See [exact commands](docs/evidence/pr51-local.json).
- PR50 run48857640974 passed security/Windows/macOS but Linux benchmark fixture
  rename-field returned NOT_VERIFIED (expected FAIL); other23 matched. Its full
  report was not uploaded by the former success-only artifact step; root cause
  remains unverified. Preserve the current untracked benchmark report after
  failure and print failed fixture verdict/reason/check metadata. No gate or
  expectation was weakened. Final head 3c8f0c3 passed all four required jobs.
- Reviewed and normally merged PR #44 at 0df94bb (originals 24–27) and PR #45 at
  102405f (originals 29/31/39/40). PRs #28 and #30 closed because Node 26 typings
  mismatch supported Node 22, and TS7 lacks the compatible Compiler API.
- Beta.4 packages init alias/junction denials, existing-policy preservation,
  clock-independent atomic task lineage/rollback, correct exits and private API
  query diagnostics. Root handles are not same-privilege filesystem transactions;
  task completion remains advisory. React/DOM 19.3.1 render together; TypeScript
  6.0.3 remains supported. Before/after regressions and exact 22-command candidate
  proof remain under docs/evidence; local no-image skips are explicit.
- Fresh anonymous exact-source clone passes all 16 preparation/build commands,
  offline conflict/control and five clean-provenance packages.
  [Clean-source proof](docs/evidence/beta4-clean-source-build.json).
- Published new immutable beta.4 through existing tag CI. Linux CI separately
  executes 24 synthetic fixture expectations, five real-container demo modes and
  four required Docker regressions. Three mocked-API browsers pass 19 checks
  each; web 12/a11y 9/site 30/axe 32 selected states pass. Axe incompletes remain;
  this is not accessibility certification or authenticated provider evidence.
- Deployed/checked Site 7 with approved locked V2 design; exact static bytes and
  original notices remain. No Go/MCP API, project code or sessions are uploaded.
- This post-publication batch promotes PR native compatibility to verified
  beta.4/source 619f3e4. Manual selection still requires both explicit inputs.
  It requires its own final-head CI and normal protected integration; earlier
  release CI does not stand in for that check. No new runtime tag is needed.

## Ownership and authorization

All work/tools/caches/evidence stay on D:/OpenSource; use DevChiniwala only without
switching global auth. The dashboard review checkout is atlas-pr-review-dec12.
Preserve atlas-beta4-release-record at its original revision. atlas-beta4-release-dec11 is frozen at 27fb5bd; the independent release
checkout atlas-beta4-build-dec11 is frozen at 619f3e4. Preserve the earlier Site 7 checkout.
The read-only review of Site 8 used atlas-site8-review-dec13/.sites-checkout at
`b75064f4d84d1ee62b6f2c82cac808b5842a6986`. Keep the Site ID and public audience.

Original master 8a549ba's unfinished files are privately backed up and stashed
under the owner's cleanup request, with original bytes recoverable. Claude
foundation-wave-a at 1bcdf8a stays unpublished and preserved. Use normal expected-head PR merges; no direct
master push, force update, tag/asset replacement or protection bypass. Four strict
Actions-app-bound checks include admins and resolved conversations. Review count
zero is not independent human approval.

The earlier release and Site authorizations were used. Keep normal protected
integration separate from approval to publish any new release or Site.
Security-inbox monitoring is already confirmed. Paid provider-call approval is
unanswered; no real OpenCrawl endpoint was supplied. Do not invoke models, upload
transcripts/history, post board messages, change global agents/billing or announce
externally. Mocks/client auth status are not live interoperability.

## Limits, commands and next slice

Unsupported analysis is UNKNOWN; missing required checks are NOT_VERIFIED. SQLite
coordination, hooks and claims are single-host advisory. Receipts/hashes are not
identity signatures. Containers provide defense in depth. No production/customer
productivity or independent security certification is claimed.

Use Go 1.27.5, Node 22.24.0, pnpm 10.33.2. On Windows initialize D:/OpenSource/
Enter-OpenSource.ps1 then explicitly select the owned checkout.

- go test -race ./...; go vet ./...; go build -o bin/atlas.exe ./cmd/atlas
- pnpm test; pnpm format:web:check; pnpm --filter @atlas/web build
- node scripts/web-smoke.mjs; node scripts/a11y-smoke.mjs
- node scripts/publication-smoke.mjs; node scripts/website-v2-smoke.mjs
- node scripts/hosted-smoke.mjs --require-headers --site-version=8
- node scripts/hosted-integrity-smoke.mjs

Only the approved verification path requires fresh ATLAS_DEMO_EVIDENCE. Preserve historical
generated files and record exact new commands, source and outcomes.
Keep testing branch handoff, one approval per submission, stale results and
job recovery. The next public deliverable is a verified corrective beta. Authenticated provider trials require separate consent.
No repeat release/deployment or evidence-only PR loop is needed.

## Promotion local checks — 2026-12-11

All 16 commands passed at clean 495f72564259821c40978d5ca733e678208de733: Go race (16 packages),
vet/build, Node 140, formatting/static export, offline conflict/control demo,
web 12/a11y 9, publication metadata, all three workflow files and clean/diff checks.
The static demo used no image and remained NOT_VERIFIED. Browser job checks used
the existing recorded approved fixture, not current-image execution evidence.
[Exact commands and output hashes](docs/evidence/beta4-promotion-local.json).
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
[Exact commands, output hashes and scope](docs/evidence/pr48-49-local.json).

## Scanner control correction — 2026-12-12

PR50 initial security job48856274645 failed because a random hexadecimal
synthetic key fell below the pinned generic rule entropy3.5. Reproduced the exact
missing generic-api-key assertion with controlled randomness, then fixed the
generator using distinct-character base62 permutations. Both scanner detection
assertions, same-line SHA exception and redaction check stay intact; rules are
unchanged. Focused beforeFAIL/afterPASS and normal scanner controls pass with
gitleaks8.30.1. [Evidence](docs/evidence/security-control-entropy.json).
PR50 subsequently passed the protected checks. The earlier failure is retained.

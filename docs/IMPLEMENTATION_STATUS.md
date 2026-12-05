# Implementation status

## Current: post-launch hardening

**Beta.2 candidate:** release metadata/notes are prepared for v0.1.0-beta.2 on
`codex/security-beta2`. No tag, asset, attestation or beta.2 native run exists yet.
The existing publication workflow must pass after protected integration; then
all actual artifacts and the new hosted export need their own checks. Current
Site version4 remains live and unchanged until the verified replacement exists.

**Current CI correction:** PR #35's initial macOS job145481908092 exposed a
symlinked temporary-path entry-guard failure. A local directory-junction
regression reproduces it without weakening denial checks. Canonicalizing both
module and argv paths fixes direct/aliased execution. Focused release tests10,
full138 (zero failures/skips), web12 and accessibility9 pass locally; exact proof
is beta2-release-entry-regression.json. Current-head CI is still required.

**Active security gate:** current-head CI correctly rejected cross-spawn7.1.0
under GHSA-w3gc-668g-rf8f. Local source now pins7.1.2 plus the separately affected
minimatch11.x to11.0.10, with zero known advisories in the frozen-lock audit.
Affected suites/CI must pass before integration. Beta.1's immutable downloads
retain their original affected Node dependency; native functional evidence does
not clear this advisory. See SECURITY_UPDATE_2026-12-05.md. A verified patched
release is an additional required launch step; no existing asset is overwritten.

The beta/tag is unchanged. Normal #33 merge 51d6487 equals tested tree 344d1a5;
all four required PR checks passed. This batch uses `codex/beta-launch-hardening`.

- **Implemented / locally verified:** static delivery Worker, exact hashes for
  97 original assets, five headers, per-page script-hash CSP, GET/HEAD/304/404/405
  and directory redirects. Chromium passes 12 routes, client navigation, themes
  320–3840px and six fixture dashboard tabs with zero CSP violations, API calls
  or page errors. Evidence: beta-site-worker-local.json.
- **Native published assets verified:** all five actual release targets pass 15
  checks each in run 47412480384. Downloaded artifact digests, report freshness,
  exact original script hash and clean PR test-merge source were verified.
  `beta-native-published-five.json` distinguishes PR head 1eab58f from actual
  tested merge 3464cb3 with an identical tree. This is native/static evidence;
  it does not establish model interoperability or Docker execution on macOS.
  Final new-head CI remains separate and must pass before integration.
- **Regression checks:** existing web smoke 12 and accessibility nine PASS. New
  denial cases join `pnpm test`; original missing-Go PATH failure is retained
  separately from the corrected run.
- **Deployed / verified:** Site version 4, source 4d838556, keeps the same URL
  and public audience. Both live smoke commands PASS. All 97 actual asset hashes
  and five headers match, HTTP 304/HEAD/405/308 work, normal CSP violations are
  zero and an intentional unapproved inline script is BLOCKED. The no-transform
  directive prevents documented edge JSD injection/HTML ETag removal; no global
  hosting security settings changed. Version-3 initial hash failure is retained.
- **External limits:** configured client auth is not adapter interoperability;
  no model calls or OpenCrawl endpoint. Effectiveness/uptime remain unmeasured.

Next: finish all current-head checks and protected integration, collect native
results and run separately authorized real-provider trials. Do not redeploy or
retag merely to update the evidence records.

## Previous: public beta and website verified

Protected master dd0e5cd includes normal #32 integration. Its exact head 33cb0f5
passed all four jobs in 47261984418; the actual merge tree matches. Post-merge
master CI 47271066735 independently passed all four jobs. The notification
configuration was checked and the owner confirmed the destination is monitored.
The original absence of confirmation below is historical.

The actual annotated v0.1.0-beta.1 tag points to dd0e5cd. Release workflow
47382432229 passed all four checks and publisher. Release 469506563 is public:
all eight assets downloaded anonymously, five archive checksums matched and all
eight attestations verified against the exact repository/workflow/tag/source.
The published 238-component SBOM validates against CycloneDX 1.6. Earlier local
Windows candidates had 237 components; those records are not substituted for the
published artifacts. The actual published Windows ZIP passes all 15 native static
package checks; beta-published-windows-runtime.json retains its exact archive and
tagged test-script hashes. Other published cross-builds are not silently promoted
to native-tested status.

The final publication-enabled static build passes metadata 18/web 12/a11y nine;
V2 30, credential isolation and secret scanning pass. Site source 23429b9 contains
97 copied/hash-checked static files and the preserved hosting identity. Updated
version 2 deployed privately before public access was enabled. Actual anonymous
hosted QA passes 12 routes, metadata/crawlers/notices/404, both themes/mobile,
download links and public dashboard token discard with zero API requests/errors.
`node scripts/hosted-smoke.mjs` reproduces these explicitly online checks.

Tag CI artifacts were downloaded and checked against their digests, source,
freshness and original report hashes: ten phase reports, 24 benchmark expectations,
28 Docker verification PASS/zero skips/failures, browser 12/9/30/32. Evidence:
beta-release-ci-artifact-proof.json, beta-site-publication.json, beta-hosted-smoke.json.

- **Completed/tested:** the offline core and protected integration, actual beta
  publication/provenance, published Windows native package, updated public Site
  and anonymous hosted workflow checks.
- **Partial/unverified:** authenticated providers/OpenCrawl, actual native runs
  of other published cross-builds, real-agent effectiveness and production uptime.
- **Hosting limitation:** actual responses lack HSTS/CSP/nosniff/Referrer-Policy/
  Permissions-Policy. Available Sites controls do not document custom headers;
  no unverified setting or replatforming is claimed. Local API protection is separate.
- **Next:** integrate this launch record through required CI; then native target
  and provider trials, user feedback and supported hosting-header hardening.

No paid model calls, global agent installs or production security certification.

### Earlier integrated-core checkpoint (historical)

Protected master is 7565159 after normal #20–#23 merges. #23's exact head
2a25b35 passed Linux/macOS/Windows and security in 47253087560; its actual merge
tree equals the tested tree. GitHub cross-spawn alert #1 is fixed. An anonymous
default-master clone passes install/build/doctor/offline static demo, and its
fresh binary identifies clean source 7565159. Post-merge CI 47257992494 also
passed all four jobs independently; beta-master-ci-final.json records its steps.

- **Completed and tested:** offline Git/TypeScript conflict/control flow, bounded
  approved-image candidate checks, exact receipts and fenced staging landing;
  core/ledger/clock/privacy fixes; static website/dashboard/docs; token isolation;
  dependency/bundled notices; five-target packaging, source provenance, SBOM
  generation/validation; source-bound CI evidence and protected integration.
- **Partially completed:** provider adapters and OpenCrawl have offline/mock
  coverage with real production transport paths; authenticated interoperability
  is unverified. Other target architectures remain cross-built where not native.
- **Blocked:** beta tag/publication, real release attestation, updated public Site
  and anonymous hosted QA await the owner notification-monitoring check and the
  release workflow. Source publication is complete; no beta release is claimed.
- **Unverified:** real provider accounts/workspaces, notification delivery,
  production security/uptime, hosted headers and any real-agent productivity
  effect. Axe incomplete checks are retained; no WCAG certification is claimed.

Current exact commands/paths/evidence are in the public-beta session/integration
records. The original/Claude worktrees are preserved. PR #11 is closed as
superseded, with all 15 source dispositions retained. New dependency-update PRs
are unreviewed proposals and are not automatically part of this beta.

The dated checkpoints below are historical, including pre-merge/billing states.

## Public source candidate; beta verification checkpoint

The audited source candidate is public as of 2026-12-04. Last observed master is
7e964e5 after normal protected merges of #20–#22. #23 is ready and targets master;
the final base refresh must pass its own CI. Private vulnerability reporting, dependency alerts,
secret scanning and push protection are enabled. Master requires a PR, resolved
conversations and up-to-date Linux/macOS/Windows checks bound to GitHub Actions;
admins are included and force pushes/deletions are refused. The solo-owner rule
requires zero independent approvals; this is not an independent review approval.
The security job is now required alongside all three platform checks. Exact
configuration: docs/evidence/public-source-protection-security.json. The earlier
public-source-settings.json captures the original publication-time settings.

Verified #23 source eccceca passes all four jobs in 47247916908. Downloaded
Linux/Windows/macOS artifact digests, original-report hashes, source/tree equality
and freshness were checked. The new collector retains actual native/static,
Docker and publication scopes; no historical browser files are present on
non-browser hosts. Linux confirms 24 expected benchmark outcomes (11 PASS /
12 FAIL / one NOT_VERIFIED), four individual PASS receipts and combined FAIL/PASS,
28 Docker verification results with zero skips, web 12/a11y nine/V2 30/axe 32.
Clean eccceca passes Node 130, five archives, 15 native static package assertions
and all three actual publication/package collectors. Evidence:
public-beta-current-linux-proof.json, public-beta-current-macos-proof.json and
public-beta-clean-ci-proof.json. Those proofs are tied to eccceca, not silently
promoted to a subsequent head. No release/attestation/hosted-site result is inferred.

The #22 push's first Linux job correctly returned NOT_VERIFIED on one incomplete
Docker operation. The other 23 fixture expectations matched. A single failed-job
retry passed; the PR matrix also passed independently. The original outcome and
unknown underlying cause remain in pr22-docker-operation-failure.json. No check
or expected verdict was weakened and no host fallback/retry was added to ATLAS.

The owner has not checked private vulnerability-notification delivery. Beta
publication remains gated on that check; no release/tag, attestation or Site
deployment is claimed. Follow docs/BETA_RELEASE_RUNBOOK.md for the remaining work.

Current-source follow-up: scripts/check.mjs passes all five recorded commands:
205 image-enabled Go test results with zero skips, vet/build, 130 Node tests
(including four new evidence freshness/phase regressions), and the static build.
Actionlint passes. The check wrapper now uses the same notice-generating Next
entry point as pnpm. CI has named Docker phases and a source/time/phase-bound
collector, so historical checked-in browser reports cannot appear as current
macOS/Windows proof. Native and Docker reports have separate names. Browser
artifacts are Linux-only after successful execution; broad historical globs are
removed. Feature CI runs on PRs; master pushes retain post-merge checks. The new
workflow needs actual new-head CI before integration.

Earlier public #23 head 11af3f3 passed Linux/macOS/Windows and security on run
47228679764. Its macOS job log confirms native darwin/arm64 package execution;
other architectures are not inferred. The old artifact-upload limitation above
is explicit in public-beta-ci-checkpoint.json. Both #21 runs passed all three
hosts before its normal merge. Exact local archive, WSL, SBOM and command proof:
docs/evidence/public-beta-local-proof.json. WSL bootstrap passes seven; extracted
Windows and Linux each pass CLI fault four / HTTP four / MCP seven. The generated
237-component SBOM validates against the official CycloneDX 1.6 schema.

Publication audit completed before visibility changed: all reachable local/remote
and fetched PR history, 23 PRs' collaboration text, 481 retained Actions artifacts,
119 retained workflow logs and 11 tracked screenshots. Of 600 retained items,
574 scanned clear and 26 contained 67 reviewed canonical symbol-hash fragments;
zero unresolved findings. Five negative/positive classifier controls and real
generic/vendor credential-detection controls passed. The source exception remains
limited to complete typed symbol hashes. Raw archives/reports remain private;
docs/evidence/publication-audit-summary.json records hashes and scope. This is
not a security certification. Six subsequent CI runs had no started job steps.

Clean source 302698b passes with Go 1.27.4 / Node 22.23.5: Go tests/vet, 126
Node tests, static export, five clean-provenance archives, licenses and all 15
extracted Windows package assertions with the approved image below. No required
checks were skipped. Exact command output: docs/evidence/clean-release-check.json.
Fresh browser checks pass 30 layout/interaction checks from 320px to 3840px in
both themes, 12 live/fixture web checks, nine accessibility smoke checks, public
token-discard/loopback controls, 32 axe route/theme/tab combinations with zero
violations, and local publication metadata/notices. Axe incomplete checks remain
explicit; this is not WCAG certification. No hosted/public-site QA is inferred.

Runtime follow-up: verified official security patches Go 1.27.4 / Node 22.23.5;
active requirements, go.mod, CI and both Docker base digests are updated. Fresh
upgraded-runtime Go race passes 205 results in 16 packages with no failures/skips;
Node passes 123 and the static export builds. Verifier immutable ID:
8874619a39d3b57d9c162337d7e3655146521394b71dbbe89ea76966186edae7.
Upgraded-runtime clean archives now pass; final CI and release execution remain pending.
Clean edcfafa passes five archives and 15 Windows package checks in the old
environment. Its complete image sequence takes about 826 seconds here; a first
600-second harness timeout is retained privately. The 1200-second parent budget
keeps all individual command/check limits and records their actual durations.

Target: v0.1.0-beta.1, public source candidate first, then CI-gated packages and
the existing Sites website. Repository visibility changed only after the complete
privacy/history/artifact audit passed; hosting is unchanged. No beta release is
claimed. The backend API and receipt schema are unchanged.

Implemented: patched cross-spawn 7.1.0 override/lock/notices; loopback-only dashboard
authentication; public fixture mode discards credentials and sends no API traffic;
publication-gated downloads; version-pinned asset URLs; real PNG social/favicons;
correct getting-started commands; SHA-pinned CI/security checks; release source
preconditions; reusable CI before tag publication; inventory-derived SBOM and
draft-first prerelease workflow without asset overwrite.

Local verification: 205 image-enabled Go race PASS results in 16 packages, zero
failures/skips; 123 Node tests; vet; static build; 12 real browser checks; nine
accessibility smoke checks; actual combined Docker FAIL/PASS fixtures. New browser
origin regression passes four public-looking hosts with zero API calls and a
loopback refresh/disconnect control. These intercepted origins are not deployed
sites. Npm dependency audit reports zero advisories after the patch; govulncheck
1.10.0 exits zero. Notice inventory covers 237 installed components. Local all-ref
Gitleaks scan is clear after the typed symbol-hash false-positive exception, with
a positive credential-detection control. Retained Actions artifacts/logs are still
fully audited as described above; source scanning alone did not clear publication.

Pending: exact clean-source archives, final release workflow runtime/attestation
execution, current GitHub CI/review and normal integration of the outstanding
stack. Public website/anonymous hosted QA and private vulnerability reporting are
not enabled. Real provider compatibility remains unverified. No external message,
model call, paid setting change, protected-ref update or cloud deployment occurred.

## Review closure on existing PR #22 (unmerged)

Clean 13e78cd packages are verified locally: five checked archives; extracted
Windows and nonroot WSL/Linux each pass CLI faults four, HTTP four and MCP seven.
Linux bootstrap passes seven static/install checks with NOT_VERIFIED gates when
no policy is supplied. Exact source/archive/helper hashes and command results:
docs/evidence/review-closure-final.json. Other architectures are cross-built;
no new native macOS/ARM claim or passing current GitHub CI is inferred.

All 15 original #11 findings have current source dispositions in
docs/reviews/2026-12-03-review-resolution.md. The two deferred regex cleanups are
implemented, with unchanged API branch syntax and no speed claim. Additional
confirmed fixes: fail closed on claim Query/Scan failures with private typed
error/CLI exit 4; reject missing portable-name aliases and unsupported filename
bytes. Success schemas, normal publication and ordinary Unicode paths remain.

Final source validation: 16 image-enabled Go race packages / 205 PASS results,
zero failures/skips; vet; 119 Node tests; 20 native WSL regression results; old
binary negative control plus four actual fixed CLI scenarios. Exact commands,
raw evidence and source hashes: docs/evidence/review-closure-session.json.
The source changes extend existing #22 on its codex branch, not master.

External gates persist: one fresh #22 retry (47167503634 attempt 2) was refused
before any host job started because of GitHub payments/spending state. Copilot
review quota is unavailable; no approval is claimed. No billing/protection,
global configuration, default-branch merge, live provider call or deployment.
Current source CI, review and normal integration remain required.

## Legacy OpenCrawl consent follow-up (isolated, not merged)

Implemented: deprecated postRisk/postVerification/enrichTask compatibility
callbacks return local refusals, make zero network requests and expose no caller
payload. Existing explicit context/board CLI workflows remain the supported
retrieval/publication implementation. No Go API, state schema, dependency or
production low-level client change. Three new regressions failed before the
fix; focused Windows and native WSL each pass 22 tests, full Node passes 119.
Optional advertised query parameters remain supported by a positive client test.
Exact completed commands/results: docs/evidence/legacy-opencrawl-session.json.

Full local checks pass: 198 image-enabled Go race results across 16 packages,
zero failures/skips; vet, static export/formatting; supported CLI context nine,
board 16 and MCP seven; browser 12, accessibility smoke nine and notice audit
237. A fresh actual container demo reproduces individual PASS and combined
FAIL/PASS with stale/policy/landing controls. Clean-package checks and branch
CI are separate; source test results are not described as signed release proof.

Current external blocker: parent #21 latest CI 47152742056 was refused before
any test started because of GitHub payments/spending state. No account settings
were changed. This branch is based on 7382929 and has not been merged. Current
branch CI/review and real authenticated provider/hosted QA remain separate gates.
The two #11 regex performance cleanups are deferred without a performance claim.
One fresh failed-job retry (attempt 2) was requested after checking that no
previous test job started. Linux/Windows were again refused before startup with
the same billing annotations; macOS was queued when recorded. No retry loop or
account configuration change. Exact observation: legacy-opencrawl-parent-retry.json.
The final retry snapshot confirms macOS was also refused before startup, with
the same billing annotation. All three jobs are unstarted failures, not failed
application tests. See legacy-opencrawl-parent-retry-final.json.

Clean-package checks completed at 93412be: five verified archives; extracted
Windows and nonroot WSL/Linux each pass callback 22, MCP seven, context nine and
board 16 mock checks. Production modules are byte-bound to the tested source;
only the test files were overlaid. Linux bootstrap passes seven checks with
NOT_VERIFIED static gates. Exact archive/module hashes and command outputs:
docs/evidence/legacy-opencrawl-final.json. Real-provider compatibility, current
branch GitHub CI and independent review remain unverified. No merge/deployment.

## Ledger/clock follow-up (isolated, not merged)

Implemented: receipt input_shas retention during prune; transaction rollback on
malformed facts/receipt metadata; private checked JSON fingerprints; invalid
approval/fingerprint refusal; one clock snapshot per intent/lease operation.
Valid receipt/policy hash bytes, schema v4 and CLI/REST/MCP formats are unchanged.
Six baseline regression tests failed before the fixes and pass afterward.
Focused Windows race and native WSL checks pass, including an otherwise valid
synthetic tampering control. Those fixtures do not prove container execution.
Full local regression passes: 16 image-enabled Go race packages, 198 PASS results
and zero skips/failures; vet, 115 Node tests, static export/formatting, 12 browser
and nine a11y checks. Actual CLI demo records four individually passing container
receipts, incompatible combined FAIL and compatible combined PASS with staging
landing. MCP seven, mocked context nine and mocked board 16 checks pass; all
237 dependency notices are present. Exact commands/results:
docs/evidence/ledger-clock-session.json. No live provider, remote context or
deployment is exercised.

Clean functional source 53307f9 produces five checked archives with clean Git
provenance. Extracted Windows passes all 15 package workflow checks, including
actual approved-image variants. Extracted nonroot WSL/Linux passes bootstrap
seven, MCP seven, HTTP four and a real image-enabled conflict/control demo.
Candidate trees match across native packages. Exact final records/commands and
archive hashes: docs/evidence/ledger-clock-final.json. Cross-built macOS/ARM
archives have no additional native runtime claim in this batch.

Remaining: current branch CI and independent review; reconcile legacy OpenCrawl
findings with Claude separately. PR #20 records integration; this follow-up is
stacked on it. No additional master merge is implied.

External CI blocker: PR #21 functional head 53307f9 run 47149902575 has no
started jobs. GitHub annotations identify failed payments/spending-limit state;
no account settings were changed. Post-merge master 60c2914 run 47142228428
subsequently passed all three hosts. This distinction is preserved in final
package/CI evidence; the branch is not described as CI-green.

## Approved integration of #12–#19

All eight requested heads are merged into private master 60c2914 after the
user approved normal merges. Linux/macOS/Windows PR CI passed for every head;
each actual merge tree equals its tested source tree. Final tree
35668a68e60c7731bd04f2816dd4ca2632084536 equals API head 2095c6b. Exact commits,
parents, head preconditions and CI jobs: docs/evidence/stack-integration.json.
Post-merge CI 47142228428 subsequently passed all three hosts; its exact final
jobs/steps are in ledger-clock-master-ci-final.json, separate from PR results.
A fresh clean-source binary and doctor completed; no-image offline conflict and
compatible-control smoke passes with truthful NOT_VERIFIED gates while local
Docker Desktop is unavailable. No image execution is claimed for that smoke.
No code/runtime behavior changed in this bookkeeping branch. Original/Claude
worktrees, global credentials/settings, private audience and hosted preview were
preserved. Remaining #11 ledger/legacy adapter/clock work and live-provider/
authenticated hosted QA are still explicit. A release candidate is not declared.
Earlier sections below retain the source-specific implementation checkpoints.

## API failure recovery (codex/api-failure-recovery)

Implemented: verification-worker panic recovery with private failure status and
context cleanup; cancelled jobs withhold results. Shared row reads check Scan,
Rows.Err and JSON validity, discard partial results and close their connection.
Existing routes and successful response shapes remain unchanged, including []
for empty lists. Worker lifecycle stubs are explicitly unpersisted; they do not
establish successful container verification. Real SQLite regression fixtures
prove an error after a readable first row and HTTP 500 without partial/private
data. Focused Windows race and native Linux/WSL tests pass.
Exact full checks/source hashes are in docs/evidence/api-session.json after
execution. The initial full run hit the stopped Docker engine and was retained
before the approved-image rerun; no host fallback was used.
Healthy-engine full rerun passes 16 Go race packages with 183 test/subtest PASS
results, zero failures/skips; vet and CLI build pass. Against that new server,
browser 12, a11y nine and actual stdio MCP seven pass; license audit retains all
237 notices. JavaScript is unchanged from #18's 115-test matrix, not rerun and
relabeled locally. Native Linux/WSL passes all 12 new test/subtest cases.
Parent #18 CI 47005982383 and current retries for #12–#15 passed all three OSes;
#16/#17 were already green. All remain unmerged. Current API branch matrix and
independent review remain separate. No new dependency, provider call, deployment,
global preference, billing/security or protected-main change.

## MCP response hardening (codex/mcp-response-hardening)

Implemented: object-only structured CLI reports; private isError responses for
malformed output, unexpected exits, unavailable executables and bounded-process
failures; early rejection of prefixed dot/empty branch components. Expected
conflict/NOT_VERIFIED exit reports remain structured domain results. All three
tool names and the Go verification/landing authority are unchanged.
Six focused MCP tests, 115 full Node tests and seven actual stdio/CLI smoke checks
pass locally. The smoke runs in source CI and extracted packages, including a
real NOT_VERIFIED receipt without approved checks and child-failure recovery.
The 12 browser workflow checks, nine accessibility smoke checks and 237-component
license audit also pass; no missing notice or dependency change.
Malformed-output/timeout cases use disclosed injected executor tests, not real
provider runs. No new dependency. Exact final files/commands are recorded in
docs/evidence/mcp-session.json; package/current-branch CI follows the source commit.
Claude #11 compatibility was reviewed; remaining API/ledger/coordination work
is explicit in docs/reviews/2026-12-03-claude-pr11.md. This is not a release-ready
claim. Parent #17 CI 46950733203 passed Linux/macOS/Windows at 1758421; parent
packages passed native Windows/WSL container controls. The stack remains unmerged.

## Bounded policy reads (codex/bounded-policy-reader)

Implemented: 64 KiB policy bounds before unbounded allocation; root-relative
directory/file handles; observed symlink/reparse/special-file refusal; file and
directory identity/metadata checks; Unix nonblocking opening. Existing parser,
policy schema/hash and exact-candidate/receipt/landing gates remain unchanged.
Focused native Windows and Linux/WSL tests pass, including a real junction,
symlinks, FIFO/socket refusal and a counting reader proving the byte budget.
Exact completed commands/results: docs/evidence/policy-session.json and
D:/OpenSource/reviews/atlas-policy-reader. Full-source/runtime checks are recorded
there after execution, not inferred from the focused tests.

Limits: this is not an atomic snapshot against a same-privilege writer or a
deadline for a stalled kernel/filesystem. Hardlink/mount aliases are not identity
attestations. Unsupported platforms refuse opening rather than falling back.
Current parent #16 CI executes again; its prior Windows casing failure was
fixed fully by Git-native root detection at 38cef8b; the intermediate 1150920
normalization did not resolve the runner failure. Final parent CI 46845256802
passed all three hosts. Policy PR #17 CI 46950733203 also passed all three hosts
at 1758421; independent review remains separate. Clean-head five-target archives
and native Windows/WSL approved-image controls are recorded in
D:/OpenSource/reviews/atlas-policy-reader/final-session.json. #12–#17 remain
unmerged. No deployment, global
preferences, billing/protection changes, provider call or model credits used.
Local regression: 16 image-enabled Go race packages, 171 test/subtest PASS lines,
zero skips/failures; vet; 110 Node tests and static export/formatting pass. The
initial image-enabled attempt failed because Docker was stopped; its original
output is retained separately, then the healthy-engine full run passed. Five
actual CLI/container controls exercise the new reader and retain real receipts.

## Release and benchmark audit (codex/release-benchmark-audit)

Implemented: canonical current acceptance map separated from historical evidence;
24-fixture benchmark v2 with measured Git/path baselines, strict compiler oracles,
actual candidate verification only under explicit image consent, raw receipts,
exact command/OID/source hashes, descriptive quantiles and honest abstention/
invalid-baseline accounting. Missing checks never inherit oracle success. The
harness/guide ship in runtime archives with component-completeness tests.
Build/dev now enforce Next.js telemetry opt-out in the child environment through
a project-scoped wrapper, preserving global preferences and the static export.

Seven initial focused benchmark tests and five real CLI no-image cases pass. The
image-enabled corpus met all 24 expectations, with 11 PASS/12 FAIL/1 NOT_VERIFIED
gates and 12 PASS/11 FAIL/1 NOT_VERIFIED required checks. Unsupported analysis
retains NOT_VERIFIED after compiler success; invalid baseline attribution remains
UNKNOWN. Raw metrics, commands, source bytes and receipts are retained. A focused
metadata follow-up prevents unrelated parent repositories supplying provenance.
Exact completed source/full-corpus/native package commands, results and hashes are in
docs/evidence/benchmark-session.json and D:/OpenSource/reviews/atlas-release-benchmarks.
No performance advantage or real-agent productivity claim is made. Historical
v1 data remains intact. Initial module-resolution defect is recorded separately.
Current regression: 16 image-enabled Go race packages / 167 test/subtest PASS
lines, zero skips/failures; vet; 108 Node tests plus two focused build-wrapper
tests; static export/formatting and 237-package notice audit pass. Build/dev
opt-out, exit/error propagation and interruption cleanup are covered. The
benchmark route's exported copy is checked directly; browser evidence follows
the existing 12-check workflow and nine-check accessibility smoke.

Blocked/unverified: #12–#15 remain unmerged; #15 current CI started zero jobs due
to billing/spending and Copilot review quota is exhausted. Real providers, hosted
authenticated QA, current macOS/ARM runtime and release/signing remain external
gates. No billing/protection/audience/deployment or live-provider change. Next:
restore matrix/review and integrate in order, then repeat clean-checkout release
checks; review Claude's separate #11 against current architecture.
Next unblocked hardening: replace policy Load's read-before-size-check with a
bounded regular-file/path-safe reader and real oversized/special/symlink tests.
This known resource/path gap remains open; current fixtures are not a claim of
complete hostile-repository resilience.

## Board reconciliation (codex/opencrawl-board-reconcile)

Implemented: offline exact-query previews; explicit hash-bound bounded reads;
discovered pinned board_list/board_read; strict schema/response budgets; exact
actor/channel/text matching; untrusted observations; transactional idempotency,
integrity, retention and metadata lineage. Connection/state races discard results.
Remote bodies/instructions are never retained. Observation projection v1 leaves
core ledger v4, board dispatch v1, REST/MCP and verification gates unchanged.
Neither match nor no-match changes delivery or permits retry/deletion/landing.

Exact files, commands, results and hashes: docs/evidence/reconcile-session.json
and D:/OpenSource/reviews/atlas-board-reconcile. The real CLI mock now has 16 checks;
focused Node publication/read adapters pass 14 tests. Full-suite and package
results are recorded there after execution, not inferred from synthetic receipts.
Image-enabled Go race suite passes 16 packages with 167 test/subtest PASS lines,
zero skips/failures; vet, 99 Node tests, focused 14 adapters, four native WSL
observation tests and native CLI consent/race tests pass. Web export/formatting
and the 237-package notice audit pass. Approved Docker control records real PASS,
mock ACK and exact staging CAS. Initial image-absent Go run's four skips are
retained separately, then rerun with the validated immutable image. Final browser
and accessibility checks pass 12/9. A focused follow-up verifies future observation
schemas cannot be deleted by an older binary; its rollback preserves publication.

Blocked/unverified: #14 CI started no jobs due to account billing/spending; review
quota is exhausted. #12/#13/#14 remain unmerged. Native macOS/ARM execution and
authenticated provider behavior remain unverified. No live provider/model call,
deployment or billing/security change. A bounded no-match never proves absence;
an exact match cannot distinguish identical attempts or establish exactly-once
delivery. Next: review the stack after CI restoration, then audit remaining core
acceptance gaps and benchmark reproducibility.

## Board notification consent (codex/opencrawl-board-consent)

Completed locally: offline receipt-only previews; discovery-only preparation;
payload/destination/schema/expiry-bound workspace visibility consent; reserved
single dispatch; typed acknowledged/not-sent/unknown outcomes; metadata-only
transactional events; explicit safe local deletion. No auto-post, account setup,
presence, mentions, follows, capture or board-derived merge authorization. The
new component migration v1 leaves core ledger v4 and REST/MCP gates unchanged.
Shared transport preserves context behavior and rejects secondary endpoints,
remote schema evaluation and unsupported responses. See BOARD_NOTIFICATIONS.md.

Passed locally: 16 Go race packages / 158 test/subtest PASS lines (no skips or
failures in serial run), vet, 91 Node tests and focused schema/package/rollback
follow-ups; ten CLI/Git/SQLite board checks with a local mock; approved real
Docker compatible candidate PASS, mock ACK and exact staging CAS landing. A
NOT_VERIFIED receipt remains unlandable after ACK. Web export/formatting, 12
browser and nine a11y checks passed. Exact commands/paths/hashes and source-specific
package evidence: board-session.json and D:/OpenSource/reviews/atlas-board-consent.
Initial parallel execution hit bounded Docker transport deadlines in two existing
cases; failed evidence is retained and production limits were unchanged.

Blocked/unverified: parent PR #13 rerun again started no CI jobs due to GitHub
account billing/spending restrictions. #12/#13 remain unmerged; this branch is
stacked on f2c90ec, with independent review and current matrix still required.
No billing change, protection bypass, live OpenCrawl/model call or deployment.
Real authenticated board ACL/identity/delivery semantics are unverified. This is
not an exactly-once system or a release-readiness claim. Automatic ambiguous-write
reconciliation/retry is absent. Next: restore CI/review the stack and implement
strictly read-only reconciliation evidence without automatic redispatch.

## Explicit task context (codex/opencrawl-task-context)

Completed locally: preview/hash/consent-bound context retrieval, snapshot-race
discard, restricted runtime schema discovery, bounded redacted source-ID evidence,
an additive typed SQLite projection with transactional events/idempotency, stale
cache annotations, retention/deletion, and optional offline preflight attachment.
No default networking, code/title upload, remote schema compilation or gate
authorization. REST/MCP contracts and core ledger version 4 are unchanged.

Validated: Go race across 15 packages (150 test/subtest PASS lines, no skips/
failures), vet, 83 Node tests, native Linux/WSL history/consent tests, nine CLI
integration checks against a local MCP mock, default real Docker FAIL/PASS with
individual PASS and landing denial, web export/formatting, 12 browser checks,
nine a11y checks and 237 license records without missing notices. Exact commands,
changed-file hashes and captured outputs: docs/evidence/context-session.json.
Source-specific package results are retained on the branch PR and under
D:/OpenSource/reviews/atlas-task-context.

Blocked: PR #12's rerun attempt 2 again started no GitHub jobs due to account
payment/spending restrictions. This branch is stacked on unmerged df15e5e; no
new-source CI success or independent review is claimed. Billing/security settings
were not changed. Existing Claude review PR #11 uses a separate worktree and its
files were preserved. No merge of either PR was forced or bypassed.

Unverified/planned: real authenticated OpenCrawl compatibility, fetch-original
mapping, approved board posting and automatic enrichment. The SDK negotiates
legacy protocols; native 2026-07-28 support is not claimed. Cached excerpts do not
prove live permission or candidate-specific semantic freshness. Hosted preview,
live providers, signing and full Section 20 release readiness remain unverified.
Next: restore CI/review the stacked changes, then implement exact-payload board
previews/visibility-scoped posting consent with offline mocks.

## Explicit dependency import (codex/dependency-import)

Integrated PR #10 is master 4e98c4b, with identical tested/merged tree. Its PR CI
45941478758 passed Linux/macOS/Windows. Master push 45944340187 is **blocked**:
GitHub rejected every job before execution due to payments/spending limit. No
billing/security settings changed and no new-source CI success is claimed.

Completed locally: preview-first `deps import`, exact expected-hash apply,
source-root fencing, bounded file selection, license/notice retention, immutable
new-destination publication, cancellation cleanup, schema/report tests and a real
ignored-install -> reviewed bundle -> committed Git -> Docker verification fixture.
Native tsconfig mapping is explicit; there is no private compiler overlay, install,
registry call, lifecycle execution or automatic config/Git staging. Capture hashes
do not prove authorship/legal compliance. Runtime dependencies are not bundled.

Windows Go race/vet (14 packages, 141 test/subtest PASS lines, zero skips/failures),
74 Node tests (zero skips/failures), 237 notice records (none missing),
native WSL import/path/link/special-file tests, web build/
formatting and required 12 browser/9 a11y checks passed. Real Docker proves
individual PASS, incompatible FAIL, compatible PASS/land and stale/failed/policy-
changed/repeated landing refusal. Dropped scope stays NOT_VERIFIED despite a
passing compiler. Exact commands, final test counts, source hashes and outcomes:
docs/evidence/import-session.json. Native package evidence is source-specific under
D:/OpenSource/reviews/atlas-dependency-import and on the branch PR.

Partial/unsupported: automatic transitive/lockfile reconstruction, runtime package
capture, external/absolute workspace package links, legal certification and power-
loss durability. A crash can leave an unpublished reserved bundle; inspect it and
use a new name or remove only that abandoned bundle. Preview/apply never authorize
landing. Hosted/private deployment and live provider/OpenCrawl status are unchanged.
Next: review this slice and restore the matrix after billing; then implement
task-bound optional history enrichment with offline malicious-response mocks.

## Snapshot dependency context (codex/typescript-dependency-context)

Integrated master is c0bf6dc (PR #9). PR CI 45893865335 and master push CI
45897943858 passed all three hosts. The new analyzer v5 slice supports package
config inheritance, explicit ambient types/wildcards and vendored type roots
using snapshot data only. Selected package name/version, manifest hash, scoped
TypeScript/JSON content fingerprints and used-file hashes join the evidence.
Conflicting same-name/version copies, untyped entry points, absent context and
exceeded limits remain UNKNOWN. Automatic importing of ignored dependencies,
registry/lockfile reconstruction and package-authenticity attestation are absent.

Local checks passed: 72 Node tests (9 new context cases), Go race across 13
packages / 104 test/subtest PASS lines with zero skips/failures, vet, web export,
formatting, 12 live browser checks, 9 a11y checks and 237 notice records without
missing texts. The real Docker package fixture has individually green branches,
incompatible FAIL, compatible PASS/land and stale/failed/repeated/policy-change
landing denial. Reduced scope is compiler PASS but ATLAS NOT_VERIFIED. Native
compiler parity, type-root/host isolation, malicious JS config, duplicate package
identity and budget cases pass. Exact files/commands: dependencies-session.json.
Package/matrix results remain source-specific on the branch PR and under
D:/OpenSource/reviews/atlas-dependency-context. No hosted deployment or live
provider/OpenCrawl call was made; complete Section 20 readiness is not claimed.

## Integrated project-reference slice (v4, PR #9)

PR #8 merged as 16d2585 with identical tested/merged trees. PR CI 45888255655 and
master push CI 45891019920 passed all three hosts. The new analyzer v4 slice uses
the public solution builder on closed snapshot storage, with fresh in-memory
declarations and per-project options. It handles local transitive directory/JSON
references and empty solution roots. Original-source edges disclose declaration
hashes and inferred unique name-lineage mapping; ambiguity remains UNKNOWN.
Limits include 32 projects, 64 configs, bounded declaration output, unavailable
external types/config packages, outFile bundles and disabled/unsupported checking.

Local tests passed: 63 Node tests including 9 new reference tests; Go race across
13 packages (104 test/subtest PASS lines, zero skips/failures), vet, web export,
formatting, 12 live browser checks and 9 accessibility checks. The real Docker
reference fixture proves individual PASS, incompatible FAIL, compatible PASS,
stale/failed/repeated landing rejection and persisted source-mapped graph edges.
A dropped consumer project has a passing reduced compiler check but remains
UNKNOWN/NOT_VERIFIED and cannot land. Native compiler parity tests compare fresh
tsc --build output/diagnostics and differing per-project options. License audit:
237 records, no missing notices. Exact local commands/files: references-session.json
and references-* evidence. Native package/matrix results are source-specific and
tracked on the branch PR and under D:/OpenSource/reviews/atlas-project-references.
The hosted static preview is unchanged; this remains a development build.

## Integrated TypeScript project configuration (v3, PR #8)

PR #7 merged as 5e1de07 after green three-platform CI. New work is isolated on
codex/typescript-project-config. Local JSON extends (including arrays), files,
include/exclude and path aliases are implemented in the snapshot-backed parser;
root/program file lists and config hashes are reported. Focused analyzer suite:
14 passed, no skips. Full Node suite: 54 passed. Go race/vet and native Windows
Docker configured demo passed: each branch passes, incompatible combined code
fails, compatible control passes, stale/failed/repeated landing is refused.
Clean 2cfbc03 archives passed native Windows flat/configured Docker fixtures and
native WSL static/configured Docker checks. Go race: 13 packages, 104 test/subtest
PASS lines, no skips. Web export/formatting, 12 live browser checks and 9 a11y
checks passed. [PR #8 checks](https://github.com/DevChiniwala/atlas/pull/8/checks)
track final branch validation/review. Master 5e1de07 CI 45856268006 passed all
three hosts independently of the PR checks.
Project references, external config packages, unavailable types and disabled
checking stay UNKNOWN. The hosted static preview is unchanged.

Candidate configs that omit still-present, previously analyzed TS source are
UNKNOWN. The graph no longer infers deletion from such exclusions. A dedicated
Docker case requires NOT_VERIFIED even when the narrowed compiler check passes;
its receipt and landing denial are retained in tsconfig-demo-windows.json.

## Core reliability follow-up (codex/core-reliability)

Implemented locally, based on master 82c19fe:

- Private OpenCrawl metadata, credential/query URL rejection before probing,
  failed-probe preservation, --repo-aware diagnostics and analyzer startup probe.
- Exact Git blob/mode manifest, Linux tmpfs transport, trusted Go runner,
  bounded control/log channels, no host source mounts or remote Docker contexts.
  Receipts bind execution profile/manifest; legacy receipts require re-verification.
- Transactional receipt/event/graph projection shared by CLI/API/MCP. Analyzer v2
  emits exact declaration identities; migration v4 retains commit/version facts.
  Real provider metadata projects observed Git sessions; incomplete outcomes stay
  UNKNOWN, passing coverage excludes failures, and contract changes retain stale
  decision lineage. Graph freshness covers observed/analyzed commits, not a watcher.
- Ephemeral loopback smoke-test ports preserve existing previews.

Native Windows validation: `go test -race -v -count=1 ./...` with the actual image:
13 packages passed, 102 test/subtest PASS lines, no skips/failures. The previously
skipped multiple-base fixture was sequential merging, not a Git-version issue;
it now uses immutable tips to create and reject actual criss-cross history.
`go vet ./...` passed. Real Docker tests cover binary
bytes, executable modes, Unicode/comma/space paths, control-FD denial, background
process denial, isolation, missing executable, timeout, cancellation, bounded
redacted logs, recovery, stale receipts and concurrent staging CAS.
The real demo has individual PASS, incompatible FAIL and compatible PASS, plus
failed/stale/repeated landing refusal. Web export passed; live browser checks
12/12 and accessibility smoke 9/9 passed. Five binaries cross-built; 237 dependency
records have retained notices, none missing. Clean-source cd24110 archives passed
native Windows Docker and native WSL static/Docker demos; final 274cc82 Windows
archives also passed. [PR #7 checks](https://github.com/DevChiniwala/atlas/pull/7/checks)
track current Linux/macOS/Windows validation. Cross-builds do not prove native
execution on other hosts. The follow-up
also extends container recovery expiry to include bounded integrity/transport time.
Node tests: 45 passed, no skips/failures. The 20 deterministic synthetic benchmark
fixtures still classify all 10 labeled conflicts and 10 controls as expected;
raw timings are descriptive, not real-agent productivity evidence.
Exact outputs: docs/evidence/core-* and benchmark.json. Older evidence below describes its named
revision only; it does not certify the current branch.

Remaining: dependency-context branch review and explicit import/bundle coverage
for ignored dependencies, live providers/OpenCrawl (authorization/endpoint needed),
background graph refresh and any signed/public release. Hosted preview remains
the earlier owner-only static version; no deployment or audience change occurred.

Updated 2026-11-26. **Development build; the complete Section 20 release contract
is not declared complete.** Website/dashboard, packaging and readiness PRs #3/#4/#5 are merged into private
master fa97894. Master CI 45821930506 passed Linux/macOS/Windows. An owner-only
[hosted preview](https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site) is
successfully deployed as version 1. Earlier follow-up branch codex/hosted-preview
records integration/deployment evidence only. [HANDOFF](../HANDOFF.md) has ownership
and exact source/deployment identifiers.

| Area | State | Implemented and limits |
|---|---|---|
| CLI / Git | Implemented local slice | Immutable snapshots, merge-tree, worktree discovery, inspect/graph/recover/prune, JSON/exits; no implicit main mutation/push |
| TypeScript | Restricted analyzer | Compiler-bound contracts, consumers and candidate diagnostics; unsupported dependencies/configurations return UNKNOWN |
| Ledger / coordination | Single-host slice | SQLite WAL/migrations, idempotent events, tasks/intents, receipt storage, advisory fenced leases; no distributed locks |
| Verification / landing | Implemented local slice | Explicit approved pinned-image Docker policy, exact combined tree, bounded nonroot offline checks, failed/stale receipt refusal, staging CAS and recovery |
| Agent adapters | Offline-tested, live unverified | Reversible Claude settings/hooks and Codex JSONL subprocess; honest capabilities, privacy/idempotency tests; live model calls await quota approval |
| ATLAS MCP | Implemented | SDK stdio status/preflight/approved verify with input limits and local protocol tests |
| OpenCrawl | Read-only mock-verified | Runtime discovery, TLS/bounds/schema mapping/redacted untrusted evidence. Real endpoint unverified; board writes return authorization-required preview and are not implemented |
| Temporal graph | Recorded-data slice | Sessions/changesets/symbols/dependencies/decisions, affected/stale/coverage queries; no completeness guarantee |
| Local API | Implemented | Local auth/host/origin controls, verify/cancel jobs, branches/policy/receipt lookup. This batch adds embedding restrictions without JSON contract changes |
| Website / dashboard | Local scope implemented | Locked V2, guides, labeled simulation, real preflight/graph/receipt/job displays, themes/accessibility. Publication metadata tested; owner-only hosted static preview deployed. Hosted authenticated visual QA remains unverified |
| Benchmarks | Limited deterministic corpus | 20 synthetic cases with raw outputs; no real-agent productivity claim |
| Packaging | Verified development packages | Master native Linux amd64/macOS arm64/Windows amd64; five checksum-verified targets. WSL2 native master-package static and Docker smoke passed; remaining architectures cross-built only |
| Release / external work | Partial / awaiting inputs | Core master CI and private preview deployment passed; public audience/custom domain, live providers/OpenCrawl, signing and further native architectures remain separate decisions/gates |

## Current batch evidence

- `node scripts/check.mjs`: 11 Go packages, vet/build, 40 Node tests and Next static
  export/typecheck passed. Initial Docker skips were followed by explicit-image
  verification package tests passing (readiness-verification-tests.txt). One
  multiple-merge-base fixture was skipped there; this branch corrects its
  sequential-merge construction and passes the actual criss-cross denial.
  Linux CI now reruns image-enabled verification with race detection after the
  image build and publishes ci-verification-tests.txt; initial skips are explicit.
  Build provenance is separately asserted clean/current before packaging;
  metadata reports are written afterwards. Earlier d6b86cd dirty archives were
  rejected by the independent package audit, not accepted as clean artifacts.
- Fresh Windows Docker demo: readiness-docker-demo.json; master Linux package
  executed natively in WSL: wsl-smoke.json and wsl-docker-demo.json. Both real
  Docker demonstrations require individual PASS, incompatible FAIL, compatible
  PASS and failed/stale/repeated landing denial. WSL static-only mode returns
  NOT_VERIFIED as required.
- publication-local.json and publication-public.json: fourteen actual-export
  assertions per mode. Public uses a reserved test hostname and is not deployed.
- Browser commands/results, exact source hashes and final Git state are recorded
  in readiness-session.json. Prior master CI/test evidence remains valid only for
  the revision it names; master-ci-bd46302.json preserves the native step results.
- Formatting and diff checks are required before commit/push. No paid/provider
  calls, remote context uploads, telemetry or public deployment in this batch.

## Pending / unverified

The user approved the merge/next integration work. Owner-only Sites version 1 is
deployed; native status and unauthenticated 401 are confirmed. Public sharing and
custom-domain changes remain separate requests. Provider quota approval and the
actual OpenCrawl endpoint/auth variable name remain pending.
Continue local work independently; do not treat silence as approval. Real board
writes and automatic context enrichment are not complete. No signed/public
release, formal WCAG/physical-device certification or field performance claim.
GitHub master was observed without server branch protection; no setting changed.
The controlled ATLAS staging gate does not prevent same-user direct Git bypass.

Next milestone: review the dependency-context branch, then implement an audited
import/bundle workflow for ignored dependencies with honest UNKNOWN handling. Owner preview feedback and any public
audience/custom-domain or live-provider work remain separate requests. Detailed
criterion map: [RELEASE_AUDIT](RELEASE_AUDIT.md). Earlier records are in
[history](handoffs/2026-11-26-pre-readiness.md).


## Integration and hosted preview evidence

- pr5-integration.json and master-ci-fa97894.json: normal expected-head merge and
  passing native master CI. Integrated tree equals the prior tested ca88c10 tree.
- readiness-ca88c10-{packages,wsl,wsl-docker}.json: clean five-target archive hashes
  and exact-head native WSL static/Docker outcomes.
- hosted-preview-deployment.json: Sites version 1 succeeded; static-only source
  commit 196a991 and archive provenance. One owner account, no groups/external viewers.
- Hosted-origin export/typecheck, metadata 14 and V2 browser 28 passed before upload.
  hosted-preview-http.json confirms unauthenticated 401; authenticated visual
  validation could not run because the browser-control host is unavailable.
- The Go engine/state/transcripts are local. No model calls, real OpenCrawl access
  or global agent configuration changes. No signing/public release is claimed.

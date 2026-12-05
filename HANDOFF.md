# ATLAS coordination handoff

Updated 2026-12-05. Protected master is a266f90 after normal PR #34 integration.
The published beta.1 remains tied to dd0e5cdd89164aebbe5439adc984664d5adc9604;
its runtime dependency advisory is disclosed in SECURITY_UPDATE_2026-12-05.md.
Beta.2 is an unpublished candidate in PR #35. Do not reuse beta.1 evidence for it.
Site version 4 remains public and uses static Worker
source 4d838556ab6114527b16e8e531d3cb41f20cc954. All 97 actual hosted asset hashes
and five headers pass, including enforced CSP denial of unapproved inline code.
Previous records are preserved under docs/handoffs/2026-11-26-pre-hosting-*.

## Integrated source and authorization

The user approved verified v0.1.0-beta.1 with public source, packages/docs and
the existing Sites URL. After privacy review, publish an unannounced source
candidate for public CI; integrate through normal reviewed PRs and release only
after the gates pass. These choices do not need reconfirmation. Billing increases,
forced merges, secret/history destruction, paid models and global agent settings
remain outside that authorization. #20–#23 and #32 are merged normally. Current
launch evidence is on codex/beta-launch-record. Do not recreate the beta tag.

### Earlier integration checkpoints (historical)

The user's "yes do it" approved normal in-order merges of #12–#19 at their
requested heads after current CI passed, including base retargeting. All eight
are merged into private master. Every source head passed Linux/macOS/Windows;
every resulting merge tree equals that PR's tested head tree. Final master
60c2914 has tree 35668a68e60c7731bd04f2816dd4ca2632084536, identical to tested
API head 2095c6b. Exact heads, parents, commits and CI job evidence:
docs/evidence/stack-integration.json. No direct/force push, protection bypass,
branch deletion, deployment or repository setting change.

Post-merge run 47142228428 passed Linux, macOS and Windows. Its final job/step
record is in docs/evidence/ledger-clock-master-ci-final.json; the older snapshot
remains historical. The fresh integrated local binary
records vcs.revision=60c2914 and vcs.modified=false. Doctor completed; Docker
Desktop was unavailable, so the explicit offline demo produced CONTRACT_BREAK
and NO_DETECTED_CONFLICT with NOT_VERIFIED gates. No host fallback. Earlier
approved-image execution evidence remains tied to the tested source commits.

Remote master was integrated without changing the original local master checkout
(still 8a549ba with its existing work) or Claude's 9fbdee1 worktree. Do not reset
those worktrees. PR #20 contains the integration bookkeeping only. The subsequent
user-requested ledger/clock fixes are isolated on codex/ledger-clock-hardening,
stacked on #20. The next legacy-callback privacy slice is isolated on
codex/legacy-opencrawl-consent, based on #21 head 7382929. No additional
default-branch merge or deployment has occurred.

Earlier records below describe their checkpoints, not the latest merge state.

PR #10 merged normally after "do it" authorized the proposed integration and
dependency-import milestone. Expected head 7c7bc1d, merge 4e98c4b; identical
tested/merged tree 9e6767570a05db3cdf878e1f17a3b69f40f497ec. PR CI 45941478758
passed all three hosts. Post-merge CI 45944340187 did not start any test job:
GitHub reported failed payments/spending limit. Billing/security settings were
not modified. Do not describe that master run as passing. Exact evidence:
docs/evidence/pr10-integration.json. No independent review approval is claimed.

PR #9 merged normally after "do it continue" authorized the proposed next
integration/milestone. Expected head 0cb95bd, merge c0bf6dc; both trees are
879342cd95f3b467a99cc0f0821935f74d1f5bf7. PR CI 45893865335 and master push CI
45897943858 passed Linux/macOS/Windows. No force/admin bypass or security-setting
change. Exact record: docs/evidence/pr9-integration.json. Independent Copilot
review was unavailable due to quota; no review approval is claimed.

PR #8 merged normally after "whats next to be done do it" authorized the
previously proposed integration/next milestone. Expected head d7394bb, merge
16d2585; tested and merged trees are both 367035f3df58e29ceef1c2149d51d61ddf6ee7ee.
PR CI 45888255655 and master push CI 45891019920 passed Linux/macOS/Windows.
No force/admin bypass or repository security change. Exact integration record:
docs/evidence/pr8-integration.json. Copilot review was unavailable due to quota;
the CI result is not represented as an independent human/agent review.

PR #7 merged normally after the user replied "do it" to the proposed merge and
next TypeScript milestone. Expected head e326908, resulting merge 5e1de07; both
trees are 6656048f12bbac01ac1e94895d24032e72e55fd1. PR CI 45851490763 passed
Linux/macOS/Windows. No force/admin bypass or repository protection change.
Exact record: docs/evidence/pr7-integration.json. Master push CI is separate.

PRs #3/#4/#5 are merged. The user approved #5 with: "whats next do it i am approving do it". #5 merged normally with expected head
`ca88c10dbf083c88b1d12d64871ef0a603e115be`, resulting in `fa97894`. Its tree equals
the tested head: `b0a1a6fe5eb490199d59fdaa6f16c5b003db6552`. No force/admin bypass.
The private repository's master was observed without server branch protection;
no repository security setting changed. ATLAS's staging CAS gate is separate.

[Master CI 45821930506](https://github.com/DevChiniwala/atlas/actions/runs/45821930506)
passed Linux/macOS/Windows on the merged source. Exact integration and step records:
docs/evidence/pr5-integration.json and master-ci-fa97894.json. This document's
follow-up records integration/deployment evidence; it changes no application code.

## Workspaces and ownership

All work/caches stay on D:. The original checkout and Claude's worktree contain
separate work and must remain untouched. Engine/documentation worktree:
`D:/OpenSource/repositories/atlas-codex-core`, `codex/beta-launch-record`.
The integrated beta source branch `codex/public-beta-readiness` remains at
2a25b35; do not reset or reuse it for unrelated changes.
The prior hosting/evidence checkout remains `atlas-codex-readiness`,
`codex/hosted-preview`; no hosted deployment was changed by this core batch.
The earlier website and release worktrees remain separate. Use codex/* branches.

The hosted static source is a **different repository** at
`D:/OpenSource/repositories/atlas-site-preview`, local branch
`codex/atlas-static-preview`. Its `.openai/hosting.json` holds the exact Site ID.
Use that checkout/ID for Sites updates; do not upload the engine repository through
the Site source helper. The helper pushes to the service-provided remote branch.

## Codex completed work

PR #35's first macOS source check (job145481908092) correctly failed the
release-selection denial assertion. Node resolved the temporary module through
/private/var but argv retained the /var alias, so the CLI entry guard did not run.
The same failure was reproduced locally with a directory junction: five of six
focused tests passed before correction. The guard now canonicalizes both paths;
the original denial assertion remains, exercised for direct and aliased entries.
All ten focused release tests and full138 tests pass after correction, with zero
failures/skips. Web12 and accessibility9 also pass on the approved image fixture.
Exact local results: beta2-release-entry-regression.json. New-head CI must still
pass; no failed/superseded run is represented as a successful gate.

PR #34 is now normally merged as a266f90dc776161cfaefdeb3e3be873c3aac2a9b,
parents51d6487/c195632 and exact tested tree1975c53f. All nine c195632 checks
passed, including full Linux Docker/browser and the security gate. Current
protection remains strict/admin-enforced, four Actions-app-bound checks, no
force/deletion, resolved conversations. No independent review approval claimed.
`pr34-integration.json` records the exact jobs/parents/tree. Earlier instructions
to integrate #34 below are historical; beta.2 still needs its own integration.

The clean local b649581 beta.2 candidate built five archives; actual Windows
archive643ac76f passed15 static/native checks and retains cross-spawn7.1.2,
with7.1.0 absent from its lock. `beta2-candidate-package-windows.json` is local
candidate evidence, not published/native proof for a later source. Preserve
b649581 in branch ancestry when integrating master so this proof stays traceable.
The release-selection denial test also exposed stale old PASS records when
validation failed early. A negative test failed before correction and now
passes: generic incomplete evidence is written before parsing, no input values
leak, and a failed attempt cannot keep an earlier success record.

Beta.2 security release candidate is isolated in atlas-security-beta2 on
`codex/security-beta2`, based on #34 patched headc195632. Web release metadata
and prepared release notes declare v0.1.0-beta.2; publication flags stay disabled
in source/development builds. README explicitly says replacement packages are
not published. Do not move/recreate beta.1 tag or overwrite its eight assets.
First integrate #34 after all nine current checks, then integrate this small
version/notes update through its own checks. Publish only the exact clean
protected-master commit using the existing tag-triggered release workflow.
After publication verify all eight actual downloads/attestations/SBOM, execute
the new native packages and update the existing Site's links/export/hash proof.
Historical beta.1 package evidence must not become beta.2 evidence by relabeling.
Native workflow now also accepts an explicit published tag/source pair for the
later post-publication run. It verifies the local tag commit, bounded complete
eight-asset GitHub metadata, fixed download URLs and exact-source attestations.
Default PR checks keep beta.1 immutable; no metadata-provided URL is followed.
Offline tests deny bad selections/drafts/duplicates/invalid digests. Do not call
beta.2 verified until a real explicit post-publication run succeeds.

Security follow-up: current PR #34 head0dab857 security job145452523376 correctly
failed pnpm audit for GHSA-w3gc-668g-rf8f (cross-spawn7.1.0). Source remediation
pins MIT cross-spawn7.1.2 and only affected minimatch11.x to11.0.10; current local
frozen audit reports zero known advisories. Recheck all affected suites/current
head before integration. See SECURITY_UPDATE_2026-12-05.md. The released beta.1
lockfile is unchanged/affected; prior native15-check proofs remain functional,
not vulnerability clearance. A separately versioned patched release is needed.
No patch release, replaced tag/asset, paid call or security bypass is claimed.

Actual published native matrix now PASS on ALL FIVE targets, run 47412480384:
Linux AMD64/ARM64, macOS Intel/ARM64, Windows AMD64, 15 checks each. Downloaded
five artifact ZIPs match GitHub digests; exact clean source, script hash and job
time windows verified. Actual harness commit is GitHub's PR test merge 3464cb3,
parents base51d6487/head1eab58f; its tree matches head1eab58f. Do not substitute
workflow head for checkout identity. Public proof: beta-native-published-five.json.
The final source/hardening evidence update needs its own current-head checks;
do not claim older PR checks passed on the later documentation/source commit.

Latest hosted checkpoint: version 4 deployed successfully at 2026-12-04T20:00:54Z.
`beta-site-worker-deployment.json`, `beta-hardening-hosted.json` and
`beta-hosted-integrity.json` retain actual production results. New repeatable
`node scripts/hosted-integrity-smoke.mjs` checks every original asset hash and
all five headers, HEAD/304/405/308, normal zero CSP violations and a separate
intentional unapproved-inline script BLOCKED control. Actual page smoke passes
12 routes, both themes/mobile, downloads and six dashboard tabs, zero API/errors.
Version 3 had all headers/UI but deeper hashing exposed Cloudflare's injected
JSD bytes and removed HTML ETags. The documented no-transform cache directive
fixes both without unsafe-inline scripts or host security-setting changes.
Keep that earlier failed probe as history; source assets/CSP hashes are unchanged.

Post-launch hardening is isolated on `codex/beta-launch-hardening`, based on
normal #33 merge 51d6487 (tree identical to tested 344d1a5). Do not retag the beta.
PR #34 first native run 47411329485 caught a collector-only filename mismatch:
the original tagged script reports canonical windows/amd64, not Node win32/x64.
Linux ARM passed; Linux AMD64 package commands completed but evidence lookup
failed. The correction now tests all five canonical report names against the
tagged naming contract. Preserve that initial failed/superseded run; no release
asset or expected package check changed. Recheck all nine checks at current head.
Added `scripts/site-worker.mjs`, negative tests and real-browser smoke: original
97 assets retain exact hashes; GET/HEAD, 304/404/405, redirects and five security
headers work. Per-document CSP hashes permit Next hydration without unsafe
inline/eval scripts. No SSR, API routes, runtime dependencies or upstream fetch.
Local Chromium passes 12 routes, client navigation, both themes/mobile, six
dashboard tabs and token clearing with zero API calls/errors/CSP violations.
`beta-site-worker-local.json` is LOCAL proof; the hosted proofs above are separate. Existing
Site source uses `codex/site-security-headers`; preserve ID and public audience.

Added `published-release-smoke.mjs`, denial/download tests and five native jobs
in `published-release.yml`. Actual release archives/manifest/checksums download
anonymously, match recorded hashes/sizes and exact source/workflow attestations,
then run the original tagged 15-check package script. Runner architecture is
checked; credential variables are removed before package execution. Native CI
results must be observed before claiming all architectures executed.

Only local version/help/status checks were made for installed Codex 0.173.0 and
Claude 2.1.336. Both report configured auth; no identity/token output, model calls
or authenticated adapter run. No OpenCrawl endpoint is supplied; remote behavior
remains UNVERIFIED. Web 12/a11y nine pass with the approved fixture. The first
full Node run lacked Go in PATH (four packaging hook failures); preserve that
run separately from the corrected environment and current-head CI.

Public website checkpoint: the updated private deployment succeeded, its saved
version/source were checked, then access changed to public. Site version 2 and
deployment/access timestamps are in beta-site-publication.json. Anonymous HTTP
and browser checks pass for all 12 public routes, metadata, sitemap/robots/notices,
real 404, both themes at 320–3840px, mobile navigation, demo toggle and all five
published download links. The dashboard clears synthetic stored/fragment tokens,
renders all six tabs and makes zero API requests. No page errors. Reproduce with
`node scripts/hosted-smoke.mjs`; this explicitly online test is outside core tests.
Actual hosted screenshots and results are in beta-site-*.png / beta-hosted-smoke.json.

The final tag CI artifact audit also passes four downloaded digests, ten fresh
source/phase report hashes, 24 benchmark expectations (11 PASS/12 FAIL/one
NOT_VERIFIED), four individual PASS receipts and combined FAIL/PASS. Actual Docker
verification output has 28 PASS/zero skips/failures; browser coverage is 12/9/30/32.
See beta-release-ci-artifact-proof.json. No real-agent productivity claim is made.

Known managed-host limitation: the actual responses omit HSTS, CSP, nosniff,
Referrer-Policy and Permissions-Policy. Record this; local Go server headers do
not establish hosted headers. Available Sites configuration has no documented
custom-header field, so no unverified hosting setting or different URL was added.
Authenticated providers/OpenCrawl and additional published-architecture native
execution remain unverified. This public beta is not a production certification.

### Release/package checkpoint

Published beta checkpoint: release 469506563 was published at 2026-12-04T17:42:57Z.
Workflow 47382432229 passed all four checks and publisher. All eight actual assets
downloaded anonymously; archive checksums/manifest and every attestation passed
exact repository/workflow/tag/source verification. The actual release SBOM has
238 components and validates against CycloneDX 1.6; the earlier local Windows
inventory had 237. Exact public evidence: beta-release-verification.json,
beta-release-sbom.json, beta-release-ci-final.json. The actual published Windows
ZIP passes all 15 native static package checks (483444ms), independently of the
local candidate. Exact archive/script hashes and scope: beta-published-windows-runtime.json.

Final public-origin export with publication flag 1 passes metadata 18, web 12,
accessibility nine and secret scanning. V2 30 and hosted-origin credential checks
passed as well. The 97 static files were copied with exact hash checks into the
existing Site source; helper pushed 23429b9abc35477787fe2488cd35752f19bc001b and
packaged the matching archive. Only static output/notices and sanitized provenance
were copied. Subsequent private deployment/public cutover and anonymous QA are
recorded above; the original package record describes preparation only.

### Earlier tag/check checkpoint (historical)

Latest launch checkpoint: #32 merged normally as dd0e5cd after four required jobs
passed on exact head 33cb0f5 (47261984418). Its actual parents are 7565159 and
33cb0f5; tested/merged tree ac1f5cb252fc4a4146e97573a85746eaa5024fef matches.
Post-merge master CI 47271066735 independently passed all four jobs. No protection
bypass, direct main push or original/Claude worktree change.

The owner confirmed "Yes, I monitor it" for the configured default notification
inbox. Signed-in GitHub settings already enabled Watching/custom email. ATLAS's
Custom Security alerts subscription was saved and verified after reload. No email
address, dummy vulnerability report or claim of tested delivery belongs in evidence.
The owner notification gate is cleared; earlier unchecked records below are historical.

Fresh local beta-version archives from dd0e5cd pass all five checksums, clean Go
build provenance, 15 native Windows static package checks and official CycloneDX
1.6 validation (237 components). The original private 600-second wrapper timeout
is retained; the existing 1200-second budget passed in 655810ms without changing
per-test limits. These local archives are separate from actual GitHub assets.

Annotated tag v0.1.0-beta.1 object 74d17878dcfbc393646090d843bb17b1e3653d53
was pushed at dd0e5cd after source/protection/reporting/alert checks. Actual release
workflow 47382432229 is running full checks before its publisher. Do not infer
publication or attestation from the tag. No new Site version/access change yet.

Private raw launch records are under D:/OpenSource/reviews/atlas-public-beta-2026-12-04.
The release checkout is atlas-beta-release-dec04 on codex/beta-release. Public-origin
export currently has download publication disabled until real assets are verified.
Local web 12/a11y nine pass with the approved immutable-image fixture; an earlier
static-only, unapproved fixture was correctly refused and its timeout is retained.
Source helper opened the existing Site checkout at 196a9913, same identity/owner-only
audience. Continue BETA_RELEASE_RUNBOOK.md; never expose the older preview first.

### Earlier source-integration checkpoint (historical)

Current integration result: #23 merged normally as 7565159 after all four
required checks on exact head 2a25b35 passed (47253087560). Actual merge parents
are 7e964e5 and 2a25b35; tree 3f7395e8aab54a6664a4c8c84af696ef547c2469
equals the tested head tree. No force, admin bypass, direct main push or branch
deletion. GitHub marked cross-spawn alert #1 fixed at 2026-12-04T03:18:03Z.
Post-merge master CI 47257992494 independently passed all four required jobs.
Its actual terminal jobs/steps are in docs/evidence/beta-master-ci-final.json;
fresh artifact digest/source/phase checks are recorded separately.

An actual anonymous default-master GitHub clone passes frozen offline install,
Go 1.27.4 build, doctor and static conflict/control demo with NOT_VERIFIED gates
without policy. Its binary reports vcs.revision=7565159 and vcs.modified=false.
PR #11 was closed as superseded after checking its unchanged 9fbdee1 head and
all 15 dispositions; its branch, old discussion and Claude worktree remain.
New Dependabot version-update PRs are maintenance proposals, not approved beta
changes; particularly TypeScript major updates require analyzer parity work.

The source is public and core code is integrated. Beta tag/assets/attestation,
the new public Site and anonymous hosted QA remain BLOCKED on the owner-side
notification-monitoring check and subsequent release gates. The owner last said
"Not checked yet"; no new factual confirmation has arrived. The existing Site
was rechecked: active version 1, owner-only custom access, one owner/no viewers
or groups; no source, audience or deployment change. Do not expose its older
version while deploying the new one. Real providers remain unverified.

Working source is now a separate codex/beta-integration-record branch based on
master 7565159; preserve codex/public-beta-readiness at 2a25b35. Original master
8a549ba, Claude 9fbdee1 and the legacy integrator worktree are unchanged. Finish
the bookkeeping PR through normal checks. Owner configuration instructions and
the remaining concrete launch sequence are in docs/BETA_RELEASE_RUNBOOK.md.

### Earlier implementation checkpoints (historical)

Latest checkpoint before the final beta base refresh: #22 merged normally as
7e964e5 after PR 47233560545 and push 47233555241 attempt 2 passed all three
hosts. The push's first attempt had one incomplete Docker operation, returning
NOT_VERIFIED and no accepting receipt. Its failure/unknown underlying cause are
retained in pr22-docker-operation-failure.json; only the failed job was retried
once, with no weakened benchmark expectations or production retry/fallback.
Master now requires the security job as well as all three strict platform checks,
including administrators. Exact configuration: public-source-protection-security.json.

#23 ECC source (eccceca) passed all four jobs in 47247916908. Downloaded artifact
digests, original report hashes, freshness and tested tree equality were checked
for Linux/Windows/macOS. Linux includes distinct static/Docker package proofs;
macOS/Windows contain only actual native/publication proofs. The native Mac job
is darwin/arm64. Full 24-case benchmark expectations match (11 PASS / 12 FAIL /
one NOT_VERIFIED); four individual branch receipts PASS and the combinations
FAIL/PASS. Docker verification has 28 PASS results / zero skips; web 12, a11y
nine, V2 30 and axe 32/no violations pass. Incomplete axe checks remain explicit.
See public-beta-current-linux-proof.json and public-beta-current-macos-proof.json.

Clean eccceca also passes Node 130, five archives, 15 native static package
assertions and real native/local-publication/public-publication collectors.
Exact output: public-beta-clean-ci-proof.json. The first private validation
attempt ran MCP tests before building the CLI; that harness ordering was fixed
and the failure retained privately. The product README already builds first.
The final base refresh/documentation head still needs its own required CI before
normal #23 integration. No beta/tag, release attestation or Site deployment.
The owner notification-delivery check remains unverified; “continue” does not
establish inbox delivery. Follow BETA_RELEASE_RUNBOOK.md after the gates pass.

Latest 2026-12-04 checkpoint: #20 merged normally as ec7fcc0; #21 merged normally
as 6a1908c after both public PR/push matrices passed all three hosts. Each merge
tree equals its tested head. #22 is retargeted to master and refreshed at
bcb3423cb62a5f643adf087792cabd787af2f813; its tree still equals 7504979.
Current PR CI: 47233560545. Integration worktree atlas-beta-integrator is on
codex/legacy-opencrawl-consent; keep the original/Claude worktrees untouched.

#23 earlier head 11af3f3 passes all three hosts and security (47228679764).
Mac logs confirm native darwin/arm64; older evidence artifact globs copied
historical browser files on non-browser hosts and omitted current package output.
Do not treat those files as current proof. The follow-up collector checks source,
time, platform, execution phase and successful commands; four regressions pass.
CI now names Docker phases, uploads separate native/Docker source-bound reports
and Linux-only browser evidence, and avoids duplicate feature push/PR runs.
All checks remain present. scripts/check.mjs now uses the notice-generating Next
wrapper and passes Go 205/no skips, vet/build, Node 130 and static export.
Actionlint passes. These new workflow changes still need their own actual CI.

Clean 302698b archives additionally pass nonroot WSL bootstrap seven, native
Windows/Linux CLI four / HTTP four / MCP seven, and official CycloneDX 1.6
validation of the 237-component SBOM. Commands/hashes: public-beta-local-proof.json.
The owner answered that private vulnerability-notification delivery is not
checked. Preserve that release gate; do not fabricate a report/email test.
No beta/tag, attestation or Site deployment has occurred. The concrete remaining
sequence, including private deployment before public Site access, is in
docs/BETA_RELEASE_RUNBOOK.md. Finish normal #22/#23 integration, then require
the new security check before beta publication. No billing/protection bypass.

2026-12-04 public-source checkpoint (not a beta release): after auditing all
600 retained Actions items (481 artifacts / 119 log archives), reachable/fetched
PR history, collaboration text and 11 screenshots, the authorized unannounced
source candidate is public. No unresolved credential findings; 67 canonical
symbol-hash fragment false positives were checked against original archive bytes.
Private raw evidence is under D:/OpenSource/reviews/atlas-public-beta-2026-12-04.
The committed summary contains only scope/counts/hashes. GitHub private reporting,
dependency alerts, secret scanning/push protection are enabled. Master now requires
up-to-date three-platform Actions checks, PRs and resolved conversations including
admins; no force/deletion. Solo-owner approval count zero is not review approval.

Clean source 302698b passes patched Go 1.27.4 / Node 22.23.5 build/tests/vet,
126 Node tests, static export with downloadable dependency/bundled notices,
five archives and 15 native Windows package assertions with actual Docker checks.
Image: sha256:8874619a39d3b57d9c162337d7e3655146521394b71dbbe89ea76966186edae7.
Browser checks pass V2 30, web 12, accessibility smoke nine, 32 axe combinations
and public-origin credential refusal/loopback controls. See clean-release-check,
public-source-settings and publication-audit-summary evidence. No release,
attestation, global agent install, paid call or Site deployment is implied.
The outstanding #20–#23 stack still needs current public CI, review and normal
integration; afterwards require its new security job on master. Do not bypass
checks or change billing. Real provider compatibility and owner notification
delivery remain unverified. Preserve the original and Claude worktrees.

- Runtime audit updates active requirements, go.mod, CI and Docker base digests
  to official security patches Go 1.27.4 / Node 22.23.5. Both Windows SDK archives
  match official checksums; task toolchains/caches remain on D:. Historical
  benchmark/compiler records are not relabeled. New verifier immutable ID:
  sha256:8874619a39d3b57d9c162337d7e3655146521394b71dbbe89ea76966186edae7.
  Fresh upgraded-runtime Go race passes 205 results in 16 packages, no skips or
  failures; Node 123 and the static export pass. New-runtime clean packages/CI
  still need verification.
- Clean edcfafa passes five archives and 15 native Windows package checks, but
  uses the old Go/Node/image environment. The earlier ea056ae attempt exceeded
  its outer 600-second harness limit. Instrumentation measured about 826 seconds
  for all package commands, so the parent now allows 1200 seconds for the full
  image sequence while preserving every child/check limit. No checks were skipped.

- Public-beta preparation is isolated on `codex/public-beta-readiness`, based on
  7504979, without modifying the original or Claude worktrees. cross-spawn is
  pinned to patched 7.1.0; notices remain intact. Hosted dashboard origins discard
  fragment/saved tokens and issue no authenticated API requests. A real browser
  regression failed on the previous export, then passed four intercepted public
  origins and a loopback refresh/disconnect control. No remote host is contacted
  by that regression and no real credential is used.
- Added a publication-gated Downloads page, correct relative executable commands,
  PNG exports of the existing SVG brand assets, versioned beta asset links,
  release source fencing and inventory-derived CycloneDX output. The tag workflow
  requires the full reusable CI first and refuses an undeclared/stale tag, moving
  remote master or dirty source. No beta tag, release, merge or deployment exists
  from this batch. CI Actions are SHA-pinned; security scans, bounded retention,
  job timeouts and Dependabot configuration are implemented locally.
- Current local checks: image-enabled Go race 16 packages / 205 PASS results,
  zero failures/skips; Node 123; vet; static export; browser 12 and accessibility
  smoke nine. Actual candidate demo remains CONTRACT_BREAK/FAIL and compatible
  PASS. Npm audit now reports zero advisories; govulncheck 1.10.0 exits zero.
  Gitleaks 8.30.1 local all-ref history scan is clear after the narrowly matched
  deterministic symbol-SHA exception; a nearby generated credential is still
  detected/redacted by a positive-control test. This is not a guarantee of no
  secrets. Retained GitHub artifact/log audit, clean packages, current CI and
  final review remain gates. Private raw records are under the D: review area;
  publication summaries must contain no credentials or private payloads.

- Review-closure packages at clean source 13e78cd pass all five cross-builds,
  provenance and archive checksums. Extracted Windows and nonroot WSL/Linux each
  pass four real CLI claim/path fault scenarios, four HTTP fault checks and seven
  MCP entrypoint checks. Claim refusal/recovery uses owned temporary SQLite
  ledgers; unsupported filenames exist only in Git objects, never host devices.
  Linux bootstrap additionally passes seven static/install checks, retaining
  NOT_VERIFIED gates without policy. Exact native commands, source/archive/helper
  hashes: docs/evidence/review-closure-final.json. The subsequent bookkeeping
  commit changes no executable source. All 15 original findings have current
  dispositions; the fresh CI billing refusal and independent review remain
  external gates before normal integration of #20/#21/#22. No master merge,
  deployment, live provider/model call or billing/protection change occurred.

- The user's "do all and resolve all the fixes" expands existing PR #22 instead
  of creating another feature branch/PR. All 15 original #11 findings now have
  current fixed/superseded/false-positive dispositions in
  docs/reviews/2026-12-03-review-resolution.md. Both deferred regex cleanups are
  implemented; the dependency device matcher is precompiled as well. There is
  no measured speed claim and no blanket security/independent-review approval.
- Closure also fixes two confirmed adjacent gaps. Intent claim Query/Scan errors
  previously published as though no claim existed. A typed private refusal now
  preserves history and maps to CLI exit 4; recovery and ordinary no-claim exit 0
  are tested. Portable snapshot/import names now reject documented device
  aliases, including spaces before extensions; snapshots reject control/DEL and
  invalid UTF-8 names. Git-object tests never create reserved host filenames.
  The previous clean 93412be binary passed positive controls but returned exit 0
  after a fixture's claims table was removed. That negative control and the fixed
  native CLI scenarios are retained in D:/OpenSource/reviews/atlas-review-closure.
  Full final race run passes 205 test/subtest results in 16 packages, no failures
  or skips; vet, 119 Node tests and 20 native WSL regression results pass.
  Exact current-source commands/hashes: docs/evidence/review-closure-session.json.
- A single failed-job retry of #22's prior head f373d37 was requested for this
  continuation. Run 47167503634 attempt 2 again refused all three hosts before
  startup with payments/spending-limit annotations. No account settings changed.
  Review discussions on #11/#21/#22 contain only Copilot insufficient-quota
  notices; they are not approval. Source closure is separate from current CI,
  normal integration of #20/#21/#22, real-provider testing and hosted QA.

- Checked #20/#21: both remain open. Latest #21 run 47152742056 completed
  without starting any host test: GitHub again reports failed account payments
  or spending-limit state. Billing/security settings were not changed or retried
  blindly. The requested next slice is isolated on codex/legacy-opencrawl-consent,
  based on #21 head 7382929. Claude's worktree is clean at its recorded 9fbdee1;
  only this Codex worktree's legacy callback module is forward-adapted.
- Deprecated legacy postRisk/postVerification/enrichTask callbacks as local
  refusals with migration instructions and no caller payload. Three baseline
  regressions reproduced unauthorized HTTP discovery; fixed calls make zero
  network requests. This removes the duplicate close paths while preserving the
  implemented context/board consent workflows. The optional query proposal was
  not applied: a real successful client test confirms optional declared query
  parameters are valid. Focused Windows/native WSL suites each pass 22 tests;
  full Node suite passes 119. Full image-enabled Go race run passes 16 packages /
  198 test and subtest results with zero failures/skips; vet, static export and
  formatting pass. Rebuilt CLI context nine, board 16 and MCP seven checks pass;
  browser 12, a11y nine and 237-component notice audit pass. Actual CLI demo
  again records individually green inputs, combined FAIL/PASS and landing/stale
  controls. Exact commands/hashes: docs/evidence/legacy-opencrawl-session.json.
  A single fresh retry of #21's failed jobs was requested after the user's check;
  attempt 2 again refused Linux/Windows before startup with billing annotations,
  while macOS was still queued when captured. No settings changed or retry loop.
  No live provider, credits, global configuration, master merge or deployment.
- Clean 93412be package follow-up: five cross-builds/archives pass provenance and
  checksums. Extracted Windows and nonroot WSL/Linux each pass callback 22,
  actual MCP seven, explicit context nine and board/reconciliation 16 mock
  checks. Production modules were compared with the tested source before
  copying only the two test files into the extracted packages. Linux bootstrap
  also passes seven static/install checks with truthful NOT_VERIFIED gates.
  Exact source/archive/module hashes and commands: legacy-opencrawl-final.json.
  The #21 retry subsequently refused macOS as well; all three fresh jobs ended
  without startup, confirmed by their billing annotations. Remaining gates:
  resolve the external CI block, review the unmerged #20/#21 and this stacked
  slice, then authorized normal integration. Live provider and hosted QA remain
  unverified. Regex precompilation is deferred, without a correctness/performance
  claim. No executable source changed in the subsequent evidence-only update.

- Forward-adapted the ledger/clock findings from #11 after the user requested
  this next slice. Only this isolated Codex worktree changed; Claude's checkout
  and legacy OpenCrawl modules remain untouched. Prune now retains all current
  receipt input_shas plus base/candidate facts. Invalid JSON facts roll back the
  whole batch. HashChecked returns a private error; Hash has an invalid empty
  sentinel instead of a usable SHA256 of failed encoding. Approvals and landing
  reject malformed fingerprints; valid JSON hashes remain unchanged. Intent and
  lease audit timestamps use one instant each, preserving the serialized lease
  clock/fencing behavior. Six reproduced baseline failures and focused Windows
  race/native WSL regressions are retained under
  D:/OpenSource/reviews/atlas-ledger-clock. Full image-enabled Go race run:
  16 packages / 198 test and subtest PASS results, zero failures/skips; vet,
  115 Node tests, static export/formatting, 12 browser and nine a11y checks pass.
  Actual CLI demo: four individual PASS receipts, incompatible combined FAIL,
  compatible combined PASS, stale/changed-policy refusal and staging landing.
  MCP seven, mocked context nine and mocked board 16 checks pass; notice audit
  finds all 237 components covered. Commands, hashes and limits:
  docs/evidence/ledger-clock-session.json. Synthetic gate controls are not
  execution receipts. Clean-head packaging and this branch's CI are recorded
  separately in docs/evidence/ledger-clock-final.json.

- Opened PR #21 at functional source 53307f9, stacked on bookkeeping #20.
  GitHub run 47149902575 did not start any test job: all three host annotations
  report failed account payments or the spending limit. No billing/security
  setting changed. Local checks are not a passing GitHub matrix. Master run
  47142228428 completed successfully on all three hosts while local clean-head
  package checks continued. No merge, hosted update or independent approval.

- Clean functional commit 53307f9 builds all five targets and produces five
  checksum-verified archives with notices; build provenance reports no dirty
  source. Extracted Windows passes the full 15-check package workflow (actual
  approved-image demo variants, dependency imports, MCP and mocked connectors).
  Extracted nonroot WSL/Linux passes bootstrap seven, MCP seven, real HTTP four
  and the image-enabled CLI demo. Both native packages produce identical
  candidate trees for the default conflict/control fixtures. macOS/ARM archives
  are cross-built, not claimed natively exercised in this batch. Final evidence
  and exact source/archive hashes: docs/evidence/ledger-clock-final.json.
  Subsequent bookkeeping changes no executable source. Next: resolve GitHub's
  account-level CI block, rerun the current branch, obtain review of #20/#21 and
  reconcile legacy OpenCrawl findings with Claude. No automatic master merge.

- Integrated #12–#19 with expected-head GitHub merges and explicit user approval.
  Before each merge, checked the current master and candidate tree against the
  passing source head. Independently checked all eight final trees and both
  merge parents. Fetch authentication interrupted #18 preflight; no merge followed
  until an explicitly scoped DevChiniwala helper restored read access. No global
  credentials changed or secrets printed. Evidence and logs remain under
  D:/OpenSource/reviews/atlas-stack-integration.

- PR #18 head 2ef573c passes Linux/macOS/Windows CI 47005982383. Its five clean
  archives include the MCP command boundary and smoke script. Native extracted
  Windows and nonroot WSL each pass all seven actual atlas mcp entrypoint checks.
  Preview/head trees match 4f2158ddd815c870492e0077865a0f6b12dab352; exact records:
  D:/OpenSource/reviews/atlas-mcp-hardening/final-session.json.
- Retried only the failed #12–#15 CI jobs after confirming old annotations said
  no job started because of billing/spending. Current attempts all passed on
  Linux/macOS/Windows: #12 45946395707, #13 45951543531, #14 46034806324,
  #15 46051869388. #16–#18 are also green. No billing/security/ref change and
  no merge occurred. Exact current job records accompany the API session.
- API workers now catch panics, release their context and leave a private failed
  job without a receipt. Cancellation withholds a returned receipt. Shared JSON
  row reads fail closed on scanning, iteration or malformed JSON instead of
  returning partial data. Routes and successful response keys/arrays are unchanged.
  Windows race and native WSL regressions cover real SQLite errors after a valid
  first row, malformed receipt HTTP 500, worker panic/recovery and cancellation.
  Lifecycle callback stubs are not persisted receipts or execution proof.
  Exact final command/results follow in docs/evidence/api-session.json. The first
  full image run found the Docker engine stopped; its failed output is preserved
  separately before starting the existing engine and rerunning. No host fallback.
  Healthy-engine full rerun: 16 Go race packages, 183 test/subtest PASS results,
  zero failures/skips; vet and rebuilt CLI pass. New-server browser workflow 12,
  accessibility smoke nine, real MCP entrypoint seven and 237-component notice
  audit pass. Source JS is unchanged from #18's 115-test green matrix; it is not
  relabeled as a new local Node run. Clean-head packages/current API CI follow.

- Policy PR #17 head 1758421 passes Linux/macOS/Windows CI 46950733203. All five
  clean-head archives have checked SHA256 values; extracted Windows and nonroot
  WSL each passed five actual approved-image controls (1 PASS / 3 FAIL /
  1 NOT_VERIFIED). Base/head/candidate OIDs match across platforms. Merge-preview
  tree equals tested head f722f1a2691542ad20aedbe4a7214fd6887e29a7. Exact native
  archive/receipt/CI record: D:/OpenSource/reviews/atlas-policy-reader/final-session.json.
  Independent review remains unavailable due to Copilot quota; no merge occurred.
- Forward compatibility review of Claude's #11 is in
  docs/reviews/2026-12-03-claude-pr11.md. Do not cherry-pick the patch wholesale:
  graph/container implementations were replaced; its prune paths do not match
  current input_shas; skipping scan errors would retain partial-success responses.
  The ledger was untouched at that checkpoint. The current requested isolated
  follow-up adapts it; legacy OpenCrawl files and Claude's worktree remain untouched.
- MCP response handling now requires an object JSON report, returns private
  structured errors on malformed output or process failures, and rejects prefixed
  dot/empty branch components early. Tool names and approved CLI gate are unchanged.
  Six focused tests, all 115 Node tests and seven actual stdio/CLI smoke checks
  pass; the smoke script ships in packages and runs in source/package CI.
  Browser workflow 12, accessibility smoke nine and the 237-component notice
  audit also pass. Exact commands/source hashes: docs/evidence/mcp-session.json.
  The first smoke fixture incorrectly used identical branches; the CLI correctly
  refused it. The corrected fixture has two distinct committed branches. Initial
  failures and successful reruns remain in D:/OpenSource/reviews/atlas-mcp-hardening.

- Bounded-policy batch: full image-enabled Go race run passes 16 packages with
  171 PASS results and zero skips/failures; vet, 110 Node tests, static export,
  formatting, 237-component notice audit, 12 browser and nine a11y checks pass.
  Latest focused Windows/Linux runs pass five/seven test functions. Five real
  container controls produce 1 PASS / 3 FAIL / 1 NOT_VERIFIED as expected.
  Commands, source hashes and raw receipts are in docs/evidence/policy-session.json.
  Initial stopped-Docker and missing-Go-PATH failures remain preserved separately;
  both were corrected before successful reruns. Next: clean-head five-target
  packages, native extraction checks and this branch's own CI/PR review. Protected
  integration, deployment and live provider operations remain separate.

- Current benchmark parent is 38cef8b. PR #16 CI 46845256802 passed Linux,
  macOS and Windows after Git-native root detection; the two earlier Windows
  provenance failures remain recorded. This does not approve the policy branch
  or imply an independent review. Copilot quota remains unavailable separately.

- The initial path.relative follow-up at 1150920 still failed on the Windows
  runner. Root detection now uses Git's --is-inside-work-tree/--show-prefix
  semantics instead of comparing rendered filesystem paths. Nested packages
  remain un-attributed; uppercase Windows regression and diagnostic context are
  retained. Local regression and final CI 46845256802 pass; both earlier failed
  runner results remain historical evidence.

- Policy loading now confines reads with os.Root handles, rejects observed
  links/reparse points and nonregular files, checks identities/metadata before
  and after reading, and consumes at most 64 KiB plus one overflow byte. Unix
  opening is nonblocking to refuse FIFO replacement without waiting for writers.
  This is not a filesystem transaction or a stalled-filesystem I/O deadline.
  Normal JSON/schema/policy hash and verification/landing contracts are unchanged.
- Focused native Windows tests cover bounds, parser behavior, file identity and
  real junction refusal; native Linux/WSL adds real symlink/FIFO/socket checks.
  A bounded child process tests FIFO behavior without hanging the test runner.
  Full checks/receipts and exact evidence follow in policy-session.json and
  D:/OpenSource/reviews/atlas-policy-reader. No production receipt is synthesized.
- PR #16 Windows CI exposed path-casing provenance equality. The first separate
  fix in atlas-codex-benchmark-fix at 1150920 was insufficient; Git-native root
  detection at 38cef8b passed final CI. Both updates were fast-forwarded into
  this worktree without overwriting policy work. Earlier billing blocks are
  historical. No normal merge or protection bypass has occurred.

- PR #16 CI started genuine jobs on 2026-12-02. macOS passed; Windows exposed
  a case-sensitive realpath equality in benchmark provenance. The parent fix
  uses platform-aware path.relative and tests uppercase Windows paths while
  preserving nested-repository refusal. Focused native Windows regression passes.
  Earlier facc315 package evidence remains scoped to that commit, not this fix.
  Final parent CI passed at 38cef8b; review is separate. No billing/security or
  protected-main change.

- Release/benchmark audit is stacked on unmerged #15/0d09c47. Canonical
  RELEASE_AUDIT.md now distinguishes current feature-stack evidence, historical
  master and external gates; prior audit prose is retained under docs/handoffs.
  It no longer says board writes are unimplemented or old master CI proves the
  latest stack. #15 CI 46051869388 started no jobs due to billing; review quota
  remains exhausted. No billing/security/deployment or live-provider changes.
- Benchmark v2 measures actual Git/path baselines and checks generated baseline,
  branch and candidate code with a strict compiler oracle. Corpus: 24 cases,
  including textual conflict, invalid baseline and unsupported configuration.
  Optional explicit ATLAS_BENCH_TEST_IMAGE runs real candidate verification and
  stores complete receipts; no host fallback or oracle-derived gate PASS.
  Typed metrics retain abstentions/exclusions, real command timings and hashes.
  Runtime packages ship the harness/guide and reject missing components.
- Seven initial focused benchmark tests and five no-image CLI cases pass. The
  image-enabled corpus completed 24 expected outcomes: gate counts 11 PASS,
  12 FAIL, 1 NOT_VERIFIED; required checks 12 PASS/11 FAIL/1 NOT_VERIFIED. Broken
  baseline attribution stays UNKNOWN and noCheck cannot turn compiler success
  into verification. Scoped Git provenance is covered by a final regression test.
  Full source, image-enabled corpus and package results are in benchmark-session.json
  and D:/OpenSource/reviews/atlas-release-benchmarks after execution. Initial
  smoke exposed a virtual-root module-resolution error; positive oracle tests
  and the corrected smoke pass. Failed partial report remains retained locally.
- Regression: 16 image-enabled Go race packages / 167 PASS lines without skips/
  failures, vet, 108 Node tests, two Next-wrapper tests, web export/formatting
  and 237 retained license records pass. Build/dev now force project-scoped
  telemetry opt-out without changing global preferences. Exit/error/signal
  behavior is tested, and the actual build uses the wrapper.
- Local follow-up identified in this audit: verification.Load reads the policy
  before its 64 KiB guard. Bounded regular-file and symlink/special-file handling
  still need hardening with cross-platform tests; do not claim that boundary is
  complete. This is the next unblocked slice while CI is externally blocked.

- Read-only board reconciliation is implemented on a branch stacked on PR #14's
  07956f9. Offline previews bind read arguments, publication, delivery state and
  original connection metadata; --expect/--accept-read is required for networking.
  Only discovered board_list/board_read with documented read-only capability are
  callable. One bounded page or one numeric-ID read; no cursor/write fallback.
  Exact actor/channel/text matching cannot distinguish identical prior attempts:
  the provider does not return client post IDs through these read APIs.
- Observation projection v1 retains metadata/IDs with integrity checks and
  transactional idempotent events. Latest 20 observations per publication remain
  queryable; metadata events preserve earlier lineage. Eligible explicit
  publication deletion removes its observation projection. DISPATCHING and
  OUTCOME_UNKNOWN remain fenced after every observation: no retry/deletion/land.
  Reconciliation never changes delivery, receipts, verification or API contracts.
- The real CLI/Git/SQLite mock workflow now has 16 checks, including committed
  posts with lost responses, bounded list/ID matches, no-match and malicious text.
  Image-enabled Go race: 16 packages/167 PASS lines, no skips/failures; vet,
  99 Node tests, focused 14 adapters, native WSL observations/CLI, web export/
  formatting and 237-package license audit pass. Docker control: actual compatible
  PASS, mock ACK and exact staging CAS. Initial four image-absent Go skips were
  retained separately and rerun with the explicit immutable image.
  Full source/package results and exact
  commands: docs/evidence/reconcile-session.json and
  D:/OpenSource/reviews/atlas-board-reconcile. Real provider remains unverified.
- #12/#13/#14 remain open/unmerged. Current #14 CI 46034806324 started no jobs
  due to billing/spending; Copilot review quota is exhausted. No live provider,
  model call, deployment, global config or billing/security change. Claude's
  separate worktree and legacy client.mjs/board.mjs remain untouched.

- Board receipt notifications are implemented on a branch stacked on PR #13's
  f2c90ec. Preview is offline; prepare performs schema discovery only; publish
  requires exact approval hash and explicit workspace-visibility consent. No
  agent registration, presence, mentions, follow, capture or automatic post.
  Only generated immutable receipt metadata is sent, never logs/source/reasons.
  Passing receipts must contain complete approved exact-input check evidence.
- A separately numbered board projection v1 reserves dispatch with SQLite CAS
  and a transactional metadata event before the external call. Concurrent
  publishers cannot both reserve; ambiguous delivery is OUTCOME_UNKNOWN with
  no automatic retry/deletion. Schema drift/expiry/source changes refuse sends.
  Prepared/acknowledged/not-sent local records have explicit deletion; unresolved
  records remain fenced. Core ledger v4, REST/MCP and landing are unchanged.
- Shared bounded endpoint-pinned raw SDK transport now serves context and board
  paths; context regression tests passed. Claude's legacy client.mjs/board.mjs
  and review PR #11 were not modified. The pinned API has no private per-message
  visibility field: consent acknowledges authorized workspace collaborators.
- Local tests: 16 Go race packages / 158 test/subtest PASS lines, zero skips or
  failures on the serial run; 91 Node tests plus focused follow-ups; ten real
  CLI/Git/SQLite checks against a loopback board mock; real compatible Docker
  typecheck PASS -> mock notification ACK -> exact staging CAS landing. A mock
  ACK of NOT_VERIFIED never lands. Web build/formatting, 12 browser/nine a11y
  checks and source-specific package validation are recorded in board-session.json
  and D:/OpenSource/reviews/atlas-board-consent. Initial parallel race execution
  hit Docker transport deadlines in two cases (NOT_VERIFIED); failed output is
  retained, and the serial suite passed without changing production deadlines.
- Parent PR #13 CI was retried once; jobs again did not start due to GitHub
  payments/spending restrictions. Exact annotations: board-parent-ci-blocker.json.
  PRs #12/#13 remain unmerged; no billing/security/protection setting changed.
  Real workspace posting/authentication is unverified; all sends in this batch
  targeted the local mock. No deployment, global config edit or model call.

- Explicit task-bound OpenCrawl retrieval is implemented on a branch stacked on
  PR #12's df15e5e, without merging that parent while CI is blocked. The user
  authorized continuation with "do it". PR #12 CI was retried once; attempt 2
  again started no jobs because of GitHub billing/spending restrictions. Exact
  annotations: docs/evidence/context-pr12-ci-blocker.json. No billing changes.
- New context preview/fetch/show/forget commands pin sharing to query, scope,
  committed HEAD and connection fingerprint. Titles/source contents are not sent.
  Runtime tools/schema discovery retrieves at most five redacted untrusted
  excerpts with source IDs/timestamps and version/hash provenance. Unsupported
  schemas/remote output/redirects/event streams degrade; no schema refs/regexes
  are compiled and no board/capture tools are called. Snapshot races discard data.
- A separately numbered additive SQLite context projection v1 retains typed
  evidence, atomic metadata-only events, idempotent capture IDs, 24-hour/snapshot
  staleness and bounded retention with explicit deletion. Core user_version=4,
  REST/MCP contracts and verification authorization are unchanged. Optional
  preflight --context-task attaches only offline cache, preserving verdict/exit.
- Local evidence: 15 Go race packages / 150 test/subtest PASS lines, zero skips/
  failures; 83 Node tests; native WSL history/consent tests; nine real CLI workflow
  checks with a local MCP mock; default Docker individual PASS, combined FAIL/PASS
  and staging denials; web export/formatting, 12 browser and 9 a11y checks; 237
  notice records without missing texts. Exact commands/files: context-session.json.
  Source-specific package evidence is on the branch PR and under
  D:/OpenSource/reviews/atlas-task-context. No live endpoint/model/board operation
  or hosted deployment was performed. The real provider remains unverified.
- Claude's separate PR #11 (9fbdee1) owns existing client.mjs/board.mjs and core
  review fixes. They were not modified here. New context modules intentionally
  avoid overlapping that file ownership. Review/adapt #11 against current master;
  its old-baseline bind-mount assumptions are not proof about the current runner.
- Final credential follow-up refuses known bearer tokens echoed in otherwise
  valid version/provenance metadata, in both adapter output and Go persistence.
  Regression tests isolate a 64-character hex token in remote_version. Focused
  Node/Go tests pass; clean-head package evidence tracks the resulting source
  commit separately from the earlier e46d285 artifacts.

- Integrated PR #10 and implemented the explicit `deps import` CLI command.
  Preview reads named local declarations/configs and retains license/notice texts;
  apply requires the exact preview hash and a fresh vendor destination. Bounded
  os.Root reads support internal relative pnpm links and refuse escapes, selected
  symlinks, devices, executable notices, invalid metadata/JSON and exceeded budgets.
  A new snapshot publishes by rename with exclusive reservation and cancellation
  cleanup. No installs, network, lifecycle execution, automatic staging, tsconfig
  editing or analyzer cache overlay. Committed regular bundle files are used by
  both native TS config and exact-tree verification. Capture provenance is not
  legal certification, registry authentication or a signature.
- The imported-package fixture deletes its ignored source installation before
  preflight and checks: both branches individually PASS, incompatible combined
  FAIL, compatible PASS/land, stale/policy-changed/failed/repeated land denial,
  persisted original declaration edges and narrowed-scope NOT_VERIFIED. New
  schema tests validate actual CLI reports. Windows race/vet, native WSL importer
  adversarial tests, web export/formatting, 12 live browser and 9 a11y checks pass.
  Node suite: 74 PASS, zero skips/failures; Go race: 14 packages and 141 test/subtest
  PASS lines, zero skips/failures; notice audit: 237 records, none missing.
  Exact commands/counts/file hashes: docs/evidence/import-session.json; current
  source-specific packages/review records: D:/OpenSource/reviews/atlas-dependency-import.
  Retained first Node attempt failed to launch Go from PATH, then was rerun with
  the explicit toolchain. GitHub CI is blocked by billing before execution.
  No hosted deployment, model call, real OpenCrawl operation or global config edit.

- Integrated PR #9 and implemented analyzer v5's snapshot dependency context.
  Package-based configs, explicit ambient types/wildcards and local type roots
  use committed Git data only. Names/versions, manifest hashes, scoped TS/JSON
  fingerprints and selected declaration/config paths are recorded. Same-identity
  conflicting package copies, unavailable/untyped imports and exceeded budgets
  remain UNKNOWN. No host installation read, automatic importing, registry fetch,
  package-script execution or registry-authentication claim is introduced.
- Validation: 72 Node tests including 9 new context tests; Go race across 13
  packages / 104 test/subtest PASS lines, zero skips/failures; vet, static web
  build/formatting, 12 live browser and 9 a11y checks passed. Docker fixture:
  individually PASS, incompatible FAIL, compatible PASS/land, stale/failed/policy-
  changed/repeated landing rejected. Reduced selection gives compiler PASS but
  UNKNOWN/NOT_VERIFIED and landing denial. The real ledger retains original Git
  declaration edges. Typed subpaths cannot hide untyped entry points. Native
  compiler parity and host-read/JS-payload/budget tests passed; no new dependency,
  237 notice records with none missing. Exact files/commands: dependencies-session.json.
  Source-specific package/matrix results are tracked on the branch PR and under
  D:/OpenSource/reviews/atlas-dependency-context. The original synthetic fixture
  packages retain ATLAS's Apache-2.0 license; no real npm package was copied.

- Integrated PR #8 and implemented analyzer v4's local project-reference slice
  from merged master. Public solution-builder APIs preserve per-project options
  and force fresh bounded in-memory declarations. No host project/config reads,
  disk outputs, cached build trust or generated-code execution. Source edges
  disclose unique declaration-name mapping and declaration hashes; ambiguity is
  UNKNOWN. Missing/cyclic/escaping graphs and unsupported output/settings fail
  closed. Dropped consumer projects cannot establish coverage or deletion.
- Local validation: 63 Node tests (9 new reference tests), Go race 13 packages /
  104 test/subtest PASS lines, zero skips/failures, vet, web export/format check,
  12 live browser checks and 9 a11y checks passed. Real Windows Docker reference
  fixture: individual PASS, incompatible FAIL, compatible PASS/land and stale/
  failed/repeated landing denials. Dropping the consumer gives compiler PASS
  but ATLAS UNKNOWN/NOT_VERIFIED with landing denied. Both fixture ledgers retain
  original-source edges with source SHA/analyzer provenance. License inventory:
  237 records, no missing notices. Exact commands/files: references-session.json.
  Native packages and branch matrix results are tracked on the reference PR and
  in source-specific records under D:/OpenSource/reviews/atlas-project-references.
  The mutable atlas-verifier:dev tag pointed to an older image lacking the runner;
  its attempted demo correctly returned NOT_VERIFIED. Tests used the previously
  validated immutable 28ba691 image instead; failure evidence is retained locally.

- Integrated PR #7. TypeScript configuration follow-up is implemented on the
  new codex branch from merged master. Supports local JSON inheritance, explicit
  file selection, includes/excludes and local path aliases using the pinned TS
  parser and a closed snapshot filesystem. Unsupported references/packages and
  disabled checking remain UNKNOWN. Focused analyzer tests: 14 passed. Full
  Node suite: 54 passed; Go race/vet passed. Real native Windows Docker fixture
  confirms individually green branches, incompatible FAIL, compatible PASS and
  stale/failed/repeated landing refusal. Scope reductions yield UNKNOWN and do
  not establish contract deletion. The dashboard distinguishes unobserved exports
  from deletion. Go race suite: 13 packages / 104 test/subtest PASS lines, no skips.
  Clean 2cfbc03 packages passed native Windows flat/configured Docker fixtures and
  native WSL static/configured Docker checks. Current CI/review: PR #8.
  Exact files and validation manifest: docs/evidence/tsconfig-session.json.
  Final documentation check corrected the audit's stale Node count and port
  instructions; captured build output has trailing whitespace normalized only.

- Core reliability follow-up uses isolated `atlas-codex-core`, branch
  `codex/core-reliability` from master 82c19fe. OpenCrawl metadata moved to Git
  common-dir private state. Credential/query URLs fail before network or writes;
  failed probes preserve state; doctor honors --repo and probes analyzer startup.
  Focused Go tests passed; OpenCrawl Node tests 19/19 passed with no skips.
  Follow-up implementation now includes manifest-bound Git bytes/modes in Linux
  tmpfs with a trusted Go runner. Native Windows Docker tests and full two-agent
  FAIL/PASS/landing demo passed. Old receipts remain readable but cannot land
  without current profile/manifest proof; rebuild/reapprove the verifier image.
- Shared receipt/event/graph transaction now covers CLI, API jobs and MCP.
  Analyzer v2 emits exact enclosing symbol identities and explicit module scope;
  migration v4 retains snapshot/analyzer provenance with unknown legacy defaults.
  Provider metadata projects real Git sessions, with optional existing ATLAS_TASK_ID.
  Turn completion is not session closure. Missing checks yield UNKNOWN decisions;
  changed observed contracts retain stale decision lineage; coverage is PASS-only.
  Graph refresh is verification-driven and represents last-observed commits.
- Native Windows `go test -race -v -count=1 ./...` passed 13 packages (102
  test/subtest PASS lines, no skips/failures). The old multiple-base test skip
  came from a sequential-merge fixture, not Git version; immutable original tips
  now create actual criss-cross history and exercise the denial. Recovery expiry
  also includes integrity/transport budgets before a container can be reclaimed.
  Vet, five cross-builds, web export, live workflow smoke 12 and a11y smoke 9 passed.
  License audit retained 237 package records with no missing notices. Tests use
  ephemeral loopback ports and preserve the existing preview. Clean cd24110
  archives passed native Windows Docker and native WSL static/Docker demos.
  Node 45/45 and all 20 synthetic benchmark fixtures passed. New Linux/macOS
  branch validation is tracked in PR #7 checks. Final 274cc82 Windows packages
  also passed real Docker smoke. Exact files/commands/hashes: core-session.json.

- PR #7 is merged into private master. Initial macOS CI identified an overly
  broad privacy-test assertion: legitimate /private/var worktree metadata matched
  the word "private". The test now checks actual prompt/transcript sentinels and
  an explicit metadata allowlist, using a private-named worktree on every OS.
  This changed the test, not retained production data. Final three-platform CI
  passed before the authorized merge.

- Integrated locked V2 website/dashboard: responsive dark/light themes, guides,
  six-scene labeled demo, real local preflight/conflicts/graph/receipts/jobs and
  explicit fixture/live states. The Go API remains authoritative locally.
- Integrated development packaging: five targets, actual ZIP/tar.gz, source hashes,
  executable modes, symlink rejection, notices, locks and native package checks.
- Publication metadata: validated HTTPS origin, eleven public canonical/social
  routes, static robots/sitemap, dashboard noindex; local builds discourage indexing.
  Loopback Go responses deny framing without changing API JSON contracts.
- Linux CI now runs image-enabled verification adversarial tests with race
  detection after building the immutable image and retains their output. Build
  provenance is asserted clean/current before generated reports are written.
  Earlier d6b86cd dirty artifacts were rejected, not accepted as clean evidence.
- Native WSL static and Docker checks passed on the exact ca88c10 package, whose
  application tree is the integrated master's tree. Both branches pass individually,
  incompatible combined code fails, compatible combined code passes, and stale/
  failed/repeated landing attempts are refused. Static-only mode is NOT_VERIFIED.
- Created and deployed owner-only Sites **version 1** using the tested static
  export from fa97894. Uploaded source commit:
  `196a9913f787e1c032b3125c7b8530960927834e`. The static copy's 87 generated files
  were hash-checked before notices were added; the archive was checked for Git,
  environment, Go source, database and executable files. Retained legal texts ship
  with the frontend. The hosted dashboard uses clearly labeled fixture data.

## Hosted preview and privacy boundary

URL: https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site

Site ID: `appgprj_6b0829817a648191b0ca4966bd0e4e1d`.
Deployment: `appgdep_6b082a963240819196db26b17fa20a3e`, terminal **succeeded**.
Saved version ID and archive SHA256: docs/evidence/hosted-preview-deployment.json.

Audience is owner-only: owner role, one allowed account, zero groups/external
viewers. An unauthenticated HTTP request returns 401 with an authorization gate
and no ATLAS hero content. Use the owner's ChatGPT account to view it. GitHub stays
private. Hosted content is static pages/assets/demo/notices; the Go engine and
real repository/session state remain local. No connector/plugin binding is enabled.
Credentials stayed in memory and hidden stdin, never in committed source or logs.

Browser-control host was unavailable for opening the live page. Native deployment
success and private access are confirmed; authenticated hosted visual QA remains
unverified. Pre-upload browser checks passed. Public sharing/custom DNS and live
provider/model calls are separate decisions; neither was enabled by this preview.

## Exact verification evidence

- Master native CI: 11 Go packages/race checks, vet/build, 40 Node tests, default
  export, clean provenance, five targets, per-host notices/native packages and
  both metadata modes. Linux adds real Docker FAIL/PASS, image-enabled adversarial
  tests, 19 workflow checks in each of three engines, V2 28, live-server 12,
  a11y smoke 9, and axe across 30 states without serious/critical findings.
- ca88c10 exact-head archives and WSL: readiness-ca88c10-{packages,wsl,wsl-docker}.json.
- Hosted-origin build: `ATLAS_PUBLIC_ORIGIN=https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site pnpm --filter @atlas/web build`;
  `node scripts/publication-smoke.mjs` passed 14; `node scripts/website-v2-smoke.mjs`
  passed 28. Records: hosted-preview-publication.json and hosted-preview-web-smoke.json.
- `hosted-preview-http.json`: unauthenticated 401. Browser-host limitation recorded.
- Initial local commands/hashes: readiness-session.json. Its multiple-base skip
  came from a sequential-merge fixture, corrected by this branch; the real
  criss-cross rejection now passes. Historical skips are never counted as passes.

The local 3001 development preview and 7431 Go preview remain separate from the
hosted Site. Never record the Go token. Port 3000 belongs to another app; validate
process ownership before stopping listeners. Existing persistent previews were
not replaced. No model calls, real OpenCrawl calls or global agent changes.

## Remaining work and next action

PRs #12–#19 are merged, final application master 60c2914. All eight source heads
passed all three CI platforms; #19 run 47036354364 passed at 2095c6b. Post-merge
master run 47142228428 is tracked separately. This branch records integration
evidence only; do not treat the earlier approvals as blanket merge permission.
Do not modify billing/security automatically. Review/adapt Claude's separate #11
against current architecture before integrating it. Read-only reconciliation is
implemented; ambiguous delivery still needs human/provider inspection. Next:
check post-merge master CI, coordinate remaining #11 ledger/legacy adapter
ownership and intent timestamp/testing fixes, then repeat clean-checkout release checks,
keeping automatic redispatch and state promotion absent.
Live credentials and actual workspace writes require separate authorization.
The master worktree's user changes, Claude's worktree and owner-only deployment
remain untouched.

Review the hosted preview under the owner's account; public audience/custom-domain
changes require the corresponding user request. Optional live Claude/Codex checks
still need explicit model-quota approval. Real OpenCrawl requires an endpoint and
credential-variable name. Explicit board posting now has hash/visibility consent
and mock tests; no real workspace write is verified. Automatic enrichment/posting
remain absent. Explicit task retrieval is mock-tested; capture stays off.

The product remains a development build. No signed release, field performance,
formal accessibility/physical-device certification or complete arbitrary-language
analysis is claimed. Linux arm64/macOS amd64 packages are cross-built only. Hooks
are bypassable; hashes are not signatures; SQLite leases are single-host advisory
coordination. Current acceptance map: docs/RELEASE_AUDIT.md.

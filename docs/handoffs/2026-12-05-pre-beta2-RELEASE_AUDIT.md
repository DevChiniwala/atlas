# Release acceptance audit

## Current acceptance checkpoint

Post-launch update: Site version 4 source 4d838556ab6114527b16e8e531d3cb41f20cc954
is deployed publicly. Actual anonymous tests verify all 97 original byte hashes,
five security headers, 12 pages/themes/mobile, zero API/page errors and normal
zero CSP violations. A separate injected-inline control is blocked. The documented
no-transform directive prevents provider HTML injection and ETag removal found
by the initial version-3 probe. The older missing-header results below remain
historical. PR #34 adds this adapter and five-target actual published-package CI;
all current-head jobs must pass before normal protected integration. Installed
provider auth status is observed; authenticated adapter/OpenCrawl runs remain
unverified without the separate required approval/endpoint.
Actual published packages now pass 15 native checks each on all five release
architectures. Run 47412480384's five downloaded artifact digests, clean test-merge
source, tagged script hash and freshness were checked; beta-native-published-five.json
retains those scopes without promoting a PR head to a checkout commit.

Tagged beta source: dd0e5cdd89164aebbe5439adc984664d5adc9604. Its tree equals
tested #32 head 33cb0f5; all four PR and post-merge jobs passed (47261984418 and
47271066735). The owner notification-monitoring gate is now cleared by checked
configuration and explicit owner confirmation. Release workflow 47382432229 passed
all checks and publisher. Release 469506563 is public: eight anonymous downloads,
five archive checksums, exact-source attestations for every asset and official
238-component SBOM schema validation passed. Updated Site version 2 was deployed
privately and source-checked before public access. Anonymous hosted checks pass.

| Section 20 criterion | Evidence / limit | State |
|---|---|---|
| Clone and build documented source | Actual anonymous dd0e5cd clone/build/doctor/static demo; published Windows ZIP additionally passes 15 native static package checks | PASS locally |
| Accurate doctor / optional tools | Current binary and native package checks; executable availability is not provider authentication | PASS locally |
| Offline preflight without model keys | Static conflict/control fixture and anonymous-clone run | PASS |
| Git-clean semantic conflict explained | Compiler-bound references, source spans and candidate-tree diagnostics; full 24-case corpus | PASS |
| Compatible combined checks pass | Real approved-image fixture receipts and compatible corpus controls | PASS |
| Textual conflicts cannot auto-land | Required negative fixture and landing guards | PASS |
| Required checks on exact candidate / no skipped green | Manifest/tree/policy/image-bound receipts; Docker verification 28/no skips; missing-policy NOT_VERIFIED controls | PASS |
| Stale branch/target/policy receipts rejected | Actual stale/policy fixture controls and focused fence tests | PASS |
| Staging expected-old ref CAS | Transaction verifies both inputs and target; concurrent/changed-target refusals | PASS |
| No implicit protected-main mutation | Explicit owner-authorized PR merges, four enforced checks/admins included, staging-only product landing | PASS |
| Opt-in adapters preserve config | Local merge/uninstall and fake-process fixtures; authenticated providers unverified | LOCAL / PARTIAL |
| OpenCrawl mock / honest real status | Offline discovery, consent, malicious-data and failure cases; real endpoint unverified | PASS mock / UNVERIFIED real |
| No default sensitive history upload | Metadata-only defaults, retired auto-callbacks, explicit bounded consent; privacy publication audit | PASS locally |
| Truthful responsive website/dashboard | Final export 18/12/9/30; actual public version 2 passes 12 routes, both themes/mobile, demos, downloads and dashboard token clearing/zero API requests | PASS with hosting-header limitation |
| Public current-source CI evidence | #32 PR/master and beta workflow Linux/macOS/Windows/security plus publisher PASS; exact merge trees and source-bound reports | PASS |
| Reproducible measured benchmarks | Raw 24 synthetic cases, actual baseline/compiler/receipt results; no productivity claim | PASS synthetic |
| Licenses and notices retained | Native-host audits, Go/JS notices plus Next bundled notices, mandatory browser notice file | PASS audit / not legal certification |
| Current docs / handoff | This bookkeeping branch records actual integration, tests and remaining gates; history is below | UPDATED / PR PENDING |

### Original launch limitations (historical)

The public beta and website are available with measured evidence. Managed-host
responses lack HSTS/CSP/nosniff/Referrer-Policy/Permissions-Policy; the available
Sites API does not document custom response headers. Authenticated optional
providers and native execution of additional published cross-builds remain
unverified. This is not a production security certification. Earlier entries below
are historical snapshots; they do not override these results and limits.

Latest observed protected master is 7e964e5 after normal #20–#22 integration.
All three platforms passed for each integrated head; #22's first push failure
(incomplete Docker operation / NOT_VERIFIED) remains recorded separately from
its successful one-time failed-job retry. Security is now a required master
check, alongside the three strict platform checks, with no admin bypass.

#23 eccceca passes four current jobs. Verified downloaded CI artifact digests,
source/tree equality, fresh phase reports and original report hashes establish
actual native Linux/Windows/macOS scopes, Linux Docker execution, 24 expected
bench outcomes, 28 verification results/no skips and browser 12/9/30/32 coverage.
The clean source also passes Node 130, five archives, 15 static native assertions
and real package/publication collectors. Exact records: public-beta-current-linux-proof,
public-beta-current-macos-proof and public-beta-clean-ci-proof JSON files.
The final refreshed head still needs its own checks before normal #23 landing.
Owner notification delivery remains unchecked; no beta/tag, attestation or Site
deployment is claimed. Prior checkpoints below are historical.

Latest 2026-12-04 follow-up: public master 6a1908c includes normal #20/#21
merges after required checks. #22 at bcb3423 has current CI underway. Earlier
#23 11af3f3 passes all three hosts/security; new evidence-collector workflow
changes remain unmerged and require a new-head run. The collector refuses stale
source/time/platform/phase reports, replacing historical artifact globs. Its four
regressions and actionlint pass; scripts/check.mjs passes Go 205/no skips,
vet/build, Node 130 and the notice-generating static build. These are local results.

Additional clean-302698b proof: WSL bootstrap seven, Windows/Linux native CLI
four / HTTP four / MCP seven, generated SBOM validated against official
CycloneDX 1.6. See public-beta-local-proof.json and public-beta-ci-checkpoint.json.
Owner notification delivery is still unchecked. No beta/tag, attestation,
public Site deployment or anonymous hosted QA is claimed. The remaining concrete
release procedure is in BETA_RELEASE_RUNBOOK.md. Earlier dated entries are
historical snapshots and do not override this checkpoint.

2026-12-04 source-publication checkpoint: the source candidate is public after
all 600 retained Actions items, fetched PR/source history, collaboration text and
tracked screenshots were reviewed, with zero unresolved credential findings.
Private raw records stay outside this repository. Summary and configuration:
publication-audit-summary.json and public-source-settings.json. Master is now
protected by strict PR/CI requirements including administrators; no merge,
published beta or Site deployment has occurred. Independent review is not claimed.

Clean 302698b on patched Go 1.27.4 / Node 22.23.5 passes tests/vet, 126 Node
tests, the static export, five archives, notice audit and 15 native Windows
package assertions including real Docker execution. Browser coverage now passes
30 V2 checks (320px–3840px, both themes), 12 web/nine accessibility checks,
public-origin credential controls and 32 axe combinations. Required current
GitHub CI, integration, actual release/attestation and anonymous hosted QA remain.
Earlier entries below describe historical checkpoints and do not override this.

Public-beta preparation (2026-12-04) is unmerged on codex/public-beta-readiness.
The npm audit newly identified GHSA-ghv9-86vm-4v8m in cross-spawn 7.0.6; patched
7.1.0 is pinned and the fresh audit is clear. This did not demonstrate an ATLAS
exploit. Hosted dashboard token handling is now loopback-only, covered by real
browser negative/positive controls. Local checks pass Go race 205/16 packages,
Node 123, vet, static export, actual Docker demo, browser 12/a11y nine. The release
workflow and downloads are preparation, not a published beta. Retained GitHub
logs/artifacts, final clean packages, current CI, review, repository protection and
hosted public QA remain launch gates. Historical checkpoints below are not
current release approval.

Updated 2026-12-03 after approved integration of #12–#19 into master 60c2914.
Its application tree exactly matches tested API head 2095c6b. All eight source
heads passed Linux/macOS/Windows CI. Post-merge master run 47142228428 also
passed all three hosts; exact final steps: ledger-clock-master-ci-final.json.
Historical audit prose is preserved in
[the prior checkpoint](handoffs/2026-11-28-pre-release-benchmark-audit.md).
No release candidate is declared ready. LOCAL means checked locally; PARTIAL
means a material portion is incomplete; BLOCKED means an external gate is absent.

Review closure extends existing #22: all 15 #11 findings have explicit current
dispositions in reviews/2026-12-03-review-resolution.md. The remaining regex
cleanups are implemented; new regressions also close claim-read publication and
portable-name gaps. Final local Go race 205 / Node 119 / native WSL 20 pass;
the old binary negative control isolates the real claim bug after healthy
controls. Exact current-source evidence: review-closure-session.json. These
fixes are unmerged. Current CI/review still cannot be inferred from local runs:
the single fresh #22 retry was again refused before startup by GitHub billing
state, and Copilot reports insufficient review quota. No settings changed.
Clean 13e78cd package validation also passes: five verified archives; native
Windows and WSL/Linux each complete CLI faults four / HTTP four / MCP seven.
These real temporary-repository/SQLite scenarios are distinct from synthetic
gate fixtures and bootstrap NOT_VERIFIED results. Final source/archive/helper
hashes and exact commands: review-closure-final.json. No merge or deployment.

The subsequent codex/legacy-opencrawl-consent slice retires unused automatic
callbacks that opened remote sessions without scoped consent. Local refusals
replace those sessions; supported context/board workflows retain real consent
checks. Three baseline regressions reproduce the old traffic; focused Windows
and WSL each pass 22, full Node 119, Go race 198, browser 12/a11y nine and the
explicit CLI mocks pass. Exact completed commands: legacy-opencrawl-session.json.
This slice is not merged and does not establish real provider compatibility.
Parent #21 was retried once on request; fresh Linux/Windows jobs were again
refused by GitHub billing state before startup. No settings changed.
The final retry snapshot confirms all three hosts were refused. Clean 93412be
packages pass five archive checks plus callback 22 / MCP seven / context nine /
board 16 tests on extracted Windows and nonroot WSL/Linux. These are native
mock-provider checks, not real-provider approval or macOS/ARM execution proof.
Exact package/CI records: legacy-opencrawl-final.json. The new slice remains
stacked on #21 and unmerged; local success does not clear the CI/review gate.

Ledger/clock follow-up is isolated on codex/ledger-clock-hardening, stacked on
bookkeeping PR #20. Local current-source evidence: ledger-clock-session.json
(198 image-enabled Go race PASS results, 115 Node, native WSL, actual container
demo and browser/a11y checks). Retention, fingerprint-error handling, approval
validation, clock sampling and meaningful tampering regressions are fixed there;
master 60c2914 does not yet contain them. No independent approval or additional
master merge is implied. Legacy OpenCrawl findings remain separate work.

Current external blocker: #21 functional head 53307f9 CI 47149902575 was
refused before any job started (GitHub payments/spending-limit annotations).
Local test/package success cannot replace that current-source CI/review gate.
No billing, protection or deployment setting was changed.

Clean 53307f9 package validation is complete locally: five checked archives;
15 Windows package checks; nonroot WSL bootstrap/MCP/HTTP and approved-image
demo, with identical candidate trees across native default fixtures. Exact
commands/hashes and runtime scope: ledger-clock-final.json. macOS/ARM artifacts
are cross-built here; native runtime coverage is not inferred from compilation.

| Section 20 criterion | Current evidence and remaining requirement | State |
|---|---|---|
| Clone/build documented commands | Clean-head packages/provenance and native Windows/WSL extraction in reconcile-session.json and PR #15; current package checks accompany this batch. Private clone requires repository access. | LOCAL |
| Doctor accurately reports prerequisites | cmd/atlas/commands.go doctor implementation and native package doctor checks; executable/analyzer availability does not claim provider authentication. | LOCAL |
| Offline preflight without keys | Auth-contract demos, extracted package checks, benchmark generated repos; installed dependencies required once. | LOCAL |
| Git-clean semantic conflict evidence | Ten contract fixtures, actual compiler diagnostics and candidate Docker FAIL receipts; raw benchmark-v2 results. | LOCAL |
| Compatible candidate checks pass | Eleven compatible benchmark cases plus original control; actual image-enabled receipts, not static safety claims. | LOCAL |
| Textual conflict cannot auto-land | verification/landing tests and benchmark textual fixture; Git conflict has no usable combined check result. | LOCAL |
| Every required check on exact candidate | Manifest/profile/tree/image/policy receipts; container isolation, tampering, timeout and missing-runner tests. UNKNOWN never authorizes integration. | LOCAL |
| Branch/target/policy changes reject stale receipts | TestLandingFencesAndCAS and real stale/changed-policy demos; no board/context override. | LOCAL |
| Expected-old staging ref CAS | verification.Land update-ref transaction verifies both inputs and target; concurrent/stale tests. | LOCAL |
| No implicit protected-main edits/push | Target restrictions and symbolic/worktree target refusal; current feature work only pushes codex branches. Server-side branch protection is not configured by ATLAS. | LOCAL |
| Opt-in adapters preserve configuration | Repo-local Claude dry-run/merge/uninstall and fake Codex subprocess tests; Codex is a process adapter, no invented hook installation. Real model runs unverified. | PARTIAL |
| Offline OpenCrawl mock and honest real status | Context, publication and read-only reconciliation CLI/mock suites; real authenticated endpoint/ACL behavior unverified. | LOCAL (mock) |
| No default sensitive history transmission | Metadata-only adapters; explicit hash/scope/visibility opt-ins; token ingress/response tests. No live provider calls in this audit. | LOCAL |
| Truthful mobile/desktop website/dashboard | Static export, 12 Go-server browser checks and nine a11y smoke checks; hosted authenticated visual QA unverified, owner-only preview remains older fa97894. | PARTIAL |
| Core/adversarial current-source CI published | #19 run 47036354364 and post-merge master 47142228428 passed all three hosts; every #12–#18 source head is also green. All actual integrated trees match those tested heads. Ledger/clock #21 is a subsequent isolated source: its CI did not start because of GitHub billing/spending state. Local results are recorded separately. | MASTER PASS / FOLLOW-UP BLOCKED |
| Reproducible raw benchmarks without fake claims | v2 measures Git/path baselines, compiler oracles, static decisions and opt-in actual receipts; unknowns/invalid baselines and omitted experiments explicit. Full results/commands: benchmark-session.json. | LOCAL |
| Retained licenses/notices | Pinned 237-component inventory, package audit and missing-notice refusal tests. No new dependency or copied upstream implementation in benchmark follow-up. | LOCAL |
| README/status/handoff match implementation | Current canonical audit replaces stale board/CI claims; history remains separate. Exact changed files, commands and hashes in benchmark-session.json. | LOCAL |

LOCAL is not certification across all platforms or arbitrary code. Current full
local Go/Node/browser counts are in each session manifest, never inferred from
an earlier master run. Live provider testing needs separately authorized quota;
real OpenCrawl needs endpoint/auth details and explicit operation consent. No
billing, repository-protection, public audience, signing or deployment change is
implied. Native CI covers its actual host architecture; other ARM/Intel artifacts
are cross-built without additional runtime claims. Independent review is tracked separately; no approval inferred
from build results.

The benchmark does not establish real-agent productivity, production precision,
OpenCrawl effectiveness, field reliability or a performance advantage. Follow the
[benchmark guide](BENCHMARKS.md) to reproduce observations and their limitations.

Next: restore the isolated ledger/clock branch CI after the external account
block is resolved, review its clean-head packages, then reconcile legacy OpenCrawl work
with Claude. Keep publication/signing and live-provider operations explicit.

Policy-read follow-up, 2026-12-02: Load now uses root-relative handles, rejects
observed links/reparse/special files, checks identities/metadata and caps reads
at 64 KiB plus one overflow byte. Windows/WSL adversarial tests cover real
junction/symlink/FIFO/socket cases; exact full checks are in policy-session.json.
This closes the read-before-size-check gap for the tested platforms. It is not
an atomic filesystem snapshot, kernel I/O deadline or hostile-kernel certification.
Parent #16 CI 46845256802 passed at 38cef8b. The intermediate 1150920 path
normalization did not resolve the Windows runner failure. Policy #17 CI
46950733203 also passed at 1758421, with native Windows/WSL archive controls.
Treat older billing/job results as historical, not current MCP-branch readiness.

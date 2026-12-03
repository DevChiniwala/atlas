# Release acceptance audit

Reconciliation follow-up is stacked on #14/07956f9. Exact-query consent, bounded
documented reads and sanitized transactional observations are implemented; all
dispatch/receipt/landing fences remain unchanged. Evidence: reconcile-session.json.
Current #14 CI started no jobs due to billing; independent review quota is
exhausted. No authenticated provider or Section 20 readiness claim is made.

Board-consent follow-up is stacked on #13/f2c90ec. Offline preview, discovered
preparation, exact payload/visibility consent and fenced dispatch are implemented
with ten real CLI/mock checks and a real Docker PASS -> mock ACK -> staging CAS
control. Go race serial run: 16 packages/158 PASS lines, no skips/failures; Node
91 plus focused follow-ups; web build/12 browser/nine a11y checks passed. Earlier
parallel Docker deadline failures are retained, not counted as passing. Exact
evidence: board-session.json; current packages/CI are tracked on the branch PR.
Parent #13's retry was blocked before jobs by billing; no independent review,
real-workspace write validation or full Section 20 readiness is claimed.

Current task-context slice is stacked on unmerged PR #12 (df15e5e). Explicit
read-only retrieval, offline attachment and bounded typed evidence are implemented;
live provider compatibility and board writes remain unverified. Local Go race
15 packages/150 PASS lines, 83 Node tests, WSL context tests, nine real CLI/mock
workflow checks, Docker conflict/control checks, web build, 12 browser/nine a11y
checks and 237 retained notice records passed. Exact evidence: context-session.json.
PR #12 CI attempt 2 again started no jobs due to billing/spending restrictions;
source-specific package/matrix status is recorded on the branch PR. No full
release readiness or independent review is claimed. Existing PR #11 was preserved.

Current integration is PR #10, merge 4e98c4b with the tested head tree unchanged.
Its three-host PR CI 45941478758 passed. Post-merge run 45944340187 did not start
tests because GitHub reported account payment/spending restrictions. New-source
CI is blocked, not passing. Billing was not modified. See pr10-integration.json.
The dependency-import branch adds explicit preview/hash-pinned local type/config
bundling, retained notices and a real Git-only/container fixture. Local race/vet,
WSL adversarial importer checks, 74 Node tests, 237 retained notice records,
static export/formatting, 12 browser and 9 a11y
checks pass; exact final counts/evidence are in import-session.json. Source-specific
packages are tracked on the branch PR and in D:/OpenSource/reviews/atlas-dependency-import.
No full Section 20 readiness, independent review, deployment or live provider/
OpenCrawl validation is claimed. Matrix completion remains a release blocker.

Current integration: PR #9 merged as c0bf6dc; PR CI 45893865335 and master push
CI 45897943858 passed all three hosts. The dependency-context branch adds analyzer
v5's snapshot-only config/type package resolution, version/hash evidence and
conflicting-copy/untyped-import guards. Local Go race/vet, 72 Node tests, real
Docker fixtures, web export/formatting, 12 browser and 9 a11y checks passed.
Exact files/commands: dependencies-session.json. Source-specific native package
and branch-matrix results are tracked on the branch PR. Automatic importing of
ignored dependencies and registry authentication are not implemented. No complete
Section 20 release readiness or independent review is claimed.

Current integration: PR #8 merged as 16d2585; PR CI 45888255655 and master push
CI 45891019920 passed Linux/macOS/Windows. The project-reference branch adds
analyzer v4's bounded in-memory solution build, fresh declaration provenance and
original-source edge mapping. Local Go race/vet, 63 Node tests, real Docker
reference fixtures, web export, 12 browser and 9 a11y checks passed. Detailed
commands/files: references-session.json; source-specific package/matrix records
are linked from the branch PR. Referenced-project scope reduction remains
NOT_VERIFIED even with compiler PASS. Unsupported references/mappings/dependencies
remain UNKNOWN. No full Section 20 readiness or independent review is claimed.

The following source-specific records retain earlier integration/package history.

PR #7 merged as 5e1de07 with identical tested/merged trees; master push CI
45856268006 also passed Linux/macOS/Windows. The current TypeScript v3 follow-up
adds root local-config inheritance/file selection/aliases and explicit coverage
metadata. Native Windows configured Docker demo, Go race/vet and 54 Node tests
passed locally. Clean 2cfbc03 archives passed native Windows flat/configured
Docker and native WSL static/configured Docker checks. Final branch CI/review
is tracked in PR #8;
those v3 changes are now integrated by PR #8. See TYPESCRIPT_ANALYZER.md for v4 scope.

Current follow-up: `codex/core-reliability` from master 82c19fe implements private
connector state, mode-preserving exact-input execution and shared graph projection.
Native Windows Docker tests/demo and Go race tests passed; source evidence is in
core-*. Clean cd24110 archives passed native Windows Docker and native WSL
static/Docker demos; final 274cc82 Windows archives also passed. Current branch CI
is visible in [PR #7 checks](https://github.com/DevChiniwala/atlas/pull/7/checks). Older
CI below certifies only the source it names. The new execution profile rejects
legacy receipts for landing, while keeping them readable. A full Section 20
release candidate is still not declared ready. Live providers/OpenCrawl, broader
TypeScript configs, public release/signing and hosted visual QA remain separate.

Updated 2026-11-26. Private master fa97894 includes approved PR #3/#4/#5 and passed
[Linux/macOS/Windows CI 45821930506](https://github.com/DevChiniwala/atlas/actions/runs/45821930506).
This is verified development-package evidence, not a signed/public release. Owner-only hosted preview version 1 is deployed. The current follow-up records
integration and hosting evidence without changing application code. Prior detailed audit history is preserved in
[pre-readiness history](handoffs/2026-11-26-pre-readiness.md).

| Section 20 criterion | Evidence / status |
|---|---|
| Clone and build documented commands | Clean source audit d9a2a05 passed; integrated master CI passed on three OSes; exact checks and source manifests retained |
| Doctor accurate | Native extracted packages report actual tools/analyzer and OpenCrawl not connected; installed provider CLI is not authentication evidence |
| Offline preflight without keys | Master extracted packages and native WSL static fixture pass without providers; initial dependency install is separate |
| Git-clean semantic conflict explained | AuthResponse rename / old consumer yields CONTRACT_BREAK with compiler locations; real combined Docker gate FAIL |
| Compatible candidate checks pass | Real Docker individual branches PASS, compatible combined PASS on master/native package and current Windows source |
| Textual conflict cannot auto-land | Candidate-isolation/landing tests; UI has no implicit landing action |
| Required checks on exact combined tree | Receipt/image/tree/policy binding tests and actual Docker demos; static-only WSL deliberately returns NOT_VERIFIED |
| Branch/target/policy changes invalidate receipt | TestLandingFencesAndCAS plus real stale-branch/policy/repeated-land rejection and receipt-integrity tests |
| Staging expected-old OID CAS | Git transaction implementation and concurrent/stale landing tests |
| No implicit protected-main edits/push | TestProtectedAndSymbolicTargets; user-approved normal merges; no bypass. GitHub master observed without server protection; ATLAS does not configure it |
| Agent install/uninstall preserves config | Offline settings lock/merge/dry-run/uninstall and subprocess/privacy tests; live provider runs unverified, quota approval pending |
| OpenCrawl mock and honest real status | Adversarial offline MCP discovery/search mocks pass. Real endpoint unverified. Board writes are authorization-required previews, not implemented writes |
| No sensitive capture/transmission by default | Privacy/idempotency tests and explicit opt-in connector; no live provider/OpenCrawl calls in this batch |
| Website/dashboard mobile/desktop truthful data | Current 28 V2, 19 Chromium workflow, 12 actual Go-server and 9 a11y checks pass; baseline three-engine/30-state axe evidence retained |
| Core/adversarial CI evidence | Integrated master native CI passed, including image-enabled adversarial race tests. Local 11 Go packages, 40 Node tests, real container failure/isolation/timeout/recovery/CAS tests pass |
| Reproducible benchmarks | Twenty deterministic synthetic cases with raw timings/source/OIDs/environment; not real-agent productivity evidence |
| Licenses/notices | Per-host inventories/package notices verified in master CI; local 237-component inventory and pinned libvips notice supplement; no new dependency in this batch |
| README/status/handoff accurate | Current records consolidate merged state, new batch provenance, WSL evidence and unresolved external gates; exact file/command manifest in readiness-session.json |

## Current source and native evidence

`node scripts/check.mjs` records Go tests/vet/build, forty Node tests and static
build/typecheck in checks.json. The initial no-image run skipped Docker tests;
`go test -v -count=1 ./internal/verification` with explicit ATLAS_TEST_IMAGE then
passed them (readiness-verification-tests.txt). That run skipped a multiple-base
fixture later found to use sequential merges. This branch corrects it to create
actual criss-cross history; the rejection now passes. No skip is reported as a pass.
Linux CI now reruns the verification package with the built immutable image and
race detection, retaining ci-verification-tests.txt. This closes the earlier gap
where container-specific Go tests were skipped before the image existed even
though the separate Docker demonstration ran later.
The publication smoke initially wrote tracked evidence before the build source
fingerprint. Independently downloaded d6b86cd packages therefore had source_dirty
set and were rejected by the audit. Smoke now runs after packaging, and a new
CI assertion requires clean source at the exact checkout SHA before notices or
reports are generated. Those earlier dirty artifacts are not release evidence.

readiness-docker-demo.json tests current Windows source. wsl-smoke.json and
wsl-docker-demo.json test the actual master Linux amd64 package in native WSL2
Ubuntu-24.04 with Node 22.23.4 on a Linux filesystem. Archive/tool hashes are
retained; native package production installation disables lifecycle scripts.
The initial install used the registry, so the installation itself is not claimed
to be offline. Tests run after dependencies are installed require no model keys.

Native runtime coverage: Linux amd64, macOS arm64, Windows amd64 and WSL2 Linux
amd64. Linux arm64/macOS amd64 are cross-built only. Exact-head ca88c10 packaged
runtime checks are now retained alongside master evidence. The verified
application tree equals fa97894; native WSL source compilation is not claimed.

publication-local.json/publication-public.json validate fourteen groups of checks
against actual exported HTML/robots/sitemap. Public uses a reserved test hostname,
not a deployed site. Local default export is restored afterwards. New local
embedding headers are regression-tested on normal/unauthorized/error responses.

## Reproduction and boundaries

Use pinned Go 1.27.1, Node 22.23.4 and pnpm 10.33.2. Normal source checks:

    node scripts/check.mjs
    node scripts/publication-smoke.mjs
    pnpm format:web:check
    node scripts/website-v2-smoke.mjs
    node scripts/dashboard-inspection-smoke.mjs
    node scripts/web-smoke.mjs
    node scripts/a11y-smoke.mjs

Browser live-server scripts require a fresh Docker demo and ATLAS_DEMO_EVIDENCE
pointing at its evidence. Set ATLAS_DASHBOARD_PORT=0 for an ephemeral loopback
port; existing previews remain untouched. Exact environment/commands
are in readiness-session.json. Public build instructions: WEBSITE_DEPLOYMENT.md.
The WSL script takes explicit checksum-verified archive/tool paths and writes its
static result to a supplied report; the separate Docker invocation is recorded.

Development package commands remain:

    pnpm --filter @atlas/web build
    node scripts/build.mjs
    node scripts/licenses.mjs
    node scripts/package.mjs
    node scripts/package-smoke.mjs

Leave ATLAS_PUBLIC_ORIGIN unset when creating local development packages. The
five downloaded master archives match SHA256SUMS and bind to clean master bd46302.
Checksums/receipt hashes are integrity mechanisms, not publisher signatures.

Remaining gates: owner review and any requested public sharing/custom-domain change;
minimal live provider quota approval; actual OpenCrawl endpoint/auth configuration;
signing/publication decisions and additional native architecture validation.
The local product works without optional external services. No public deployment,
signed release, formal accessibility/physical-device certification or field
performance claim. Automatic OpenCrawl enrichment and board writes remain future
work. No production-readiness declaration is made.


## Hosted preview checkpoint

Sites version 1 succeeded at https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site
with owner-only permissions. One account, zero groups/external viewers; an
unauthenticated request returns 401. Exported-origin metadata (14), V2 browser
smoke (28), archive scope and copy hashes passed. Exact source/deployment/archive
IDs are retained in hosted-preview-deployment.json. The archive contains static
assets and legal notices; real Go API/state stays local. Authenticated hosted
visual/header validation remains unverified because browser control is unavailable.
This is a private hosted preview, not a public launch or signed product release.

# Release acceptance audit

## Beta.4 candidate — gates not yet completed

Merged source 102405f contains the reviewed init/task/API-log/React fixes. Its PR
checks and source-bound artifacts pass; automatic master 48758587724 now passes all
four jobs. Local22 candidate commands and structural SBOM checks pass with scoped
limits in [new evidence](evidence/beta4-candidate-local.json). Beta.4 version and notes are now prepared, not released.
New candidate checks, clean build, protected integration, exact new-tag workflow,
eight actual downloads/provenance/SBOM and all five native archives are mandatory
gates. Existing Site 6 still links beta.3. The beta.3 table below describes that
released version; none of its results are promoted to beta.4. See
[current status](IMPLEMENTATION_STATUS.md) and [release runbook](BETA_RELEASE_RUNBOOK.md).


Updated 2026-12-11. The [previous audit](handoffs/2026-12-05-pre-beta2-RELEASE_AUDIT.md)
retains historical checkpoints. PASS means the stated scope was actually checked;
it does not mean arbitrary projects, languages or providers are supported.

## Current published beta.3 gate

PR #42 integrated 83f4d80 normally after all nine relevant jobs passed, with
tested/merged tree equality; post-merge 48633195486 passes all four required jobs.
Tag 426bb1e7 points to that exact source; release workflow 48635198699 passes all
four source/security checks and publisher. Release 477290732 published 2026-12-10.
All eight actual anonymous assets/checksums/exact-source attestations pass with
self-hosted runners denied. The actual 238-component SBOM passes CycloneDX 1.6
structural schema validation; format annotations are not asserted.
[Release proof](evidence/beta3-release-verification.json), [CI](evidence/beta3-release-ci-final.json).

Native run 48642936020 passes all five actual beta.3 archives, 15 logical checks/
14 commands each and both linked version assertions. Original report digests,
clean source/script and job timing match. Site version 6 from 0afa6f7f is terminal succeeded;
actual anonymous97-asset/header/12-route/browser/CSP-control QA passes.
[Native](evidence/beta3-native-published-five.json), [deployment](evidence/beta3-site-deployment.json),
[hosted](evidence/beta3-hosted-smoke.json), [integrity](evidence/beta3-hosted-integrity.json).
Prior tags/assets/proofs remain unchanged. Beta.1 remains affected by its
[disclosed dependency advisory](SECURITY_UPDATE_2026-12-05.md).

## Section 20 evidence

| Criterion | Observed evidence / practical limit | State |
|---|---|---|
| Clone and build | Actual clean 83f4d80 clone/build/doctor/offline demo, five local clean-provenance builds and exact-source published artifacts | PASS |
| Doctor | Actual executable/adapter/container checks; configured client auth is not authenticated interoperability | PASS documented scope |
| Offline preflight | No network/model key required; deterministic static fixtures | PASS |
| Git-clean semantic conflict | AuthResponse userId/subjectId cross-file contract evidence and compiler locations | PASS |
| Compatible combined checks | Approved-image individual PASS and combined compatible PASS | PASS |
| Textual-conflict denial | Required negative fixture and staging guards | PASS |
| Exact combined-tree required checks | Tree/manifest/policy/image-bound receipts; missing checks NOT_VERIFIED, no host fallback | PASS |
| Stale receipt denial | Branch, target, policy and entitlement changes require new verification | PASS |
| Expected-old staging CAS | Actual compatible fixture landing plus stale/concurrent/failed/repeated denials | PASS |
| Protected main | Explicit normal owner-authorized PR merges; strict required checks/admin enforcement; no product main mutation | PASS |
| Adapter config preservation | Explicit local install/uninstall, unrelated-settings preservation and fake streams; live models unverified | PASS local/mock; live UNVERIFIED |
| Optional OpenCrawl | Runtime discovery, failures/schema variation/injection/consent/ambiguous-delivery mocks; no real endpoint | PASS mock; real UNVERIFIED |
| Sensitive history defaults | Metadata-only events, capture/upload off, bounded opt-in consent/redaction | PASS documented scope |
| Responsive website/dashboard | Locked V2, themes, local/fixture states, graph and jobs; Site version 6 actual 97 hashes/five headers/12 routes and blocked-inline control; public tokens cleared/zero API calls | PASS beta.3 hosted |
| Current-source CI | PR #42 all nine PASS; post-merge 48633195486 all four PASS; tag 48635198699 source/security/publisher PASS | PASS released source; promotion PR requires its own checks |
| Reproducible benchmarks | 24 labeled synthetic fixtures, real Git/path/compiler/approved-container outputs; no agent productivity claim | PASS synthetic |
| Third-party notices | Source audits, original license texts, Next bundled notices and browser notice artifact | PASS audit; not legal certification |
| Accurate docs/status | Current records reflect beta.3 / Site version 6 with exact actual release/native/hosted proofs; prior dated archives retained | PASS stated scope; no live-provider claim |

## Remaining external and production limits

Runtime regressions reproduce/fix inherited Codex pipe hangs and ignored linked
versions. Final Go 1.27.5/Node 22.24.0 local checks pass race 16 packages/205 test-subtest
records (four explicit no-image skips), vet, Node 139, web 12/a11y 9, five cross-builds,
native Windows 15 checks and nonroot WSL7 static checks. Released-source Linux CI
separately executes the new verifier and full Docker/browser suites.
[Local scope](evidence/runtime-hardening-local.json), [runtime update](RUNTIME_UPDATE_2026-12-10.md).
Native PR compatibility now selects beta.3/source 83f4d80; this tooling/docs batch
needs its own final-head CI and protected integration. It does not need another
runtime tag or Site deployment.

Authenticated Claude/Codex calls await the separate quota approval. No real
OpenCrawl endpoint was supplied. Neither is required for offline core use;
mock success is not live proof. No transcripts/history upload, board write or
paid provider call is enabled by the release workflow.

SQLite coordination is single-host advisory. Hooks are bypassable; landing
receipts/protected refs enforce integration. Containers are defense in depth.
Unsupported TypeScript configurations report UNKNOWN. A hash is not an identity
signature. Agent effectiveness/uptime and independent security/accessibility
certification remain unmeasured. Cross-machine/language extensions are roadmap
work, not blockers concealed as shipped behavior. This is an early beta.

## Next required evidence

Complete native-pin/publication-document promotion with all nine relevant
current-head jobs and normal protected integration. Then prioritize reproducible
user/adversarial feedback and separately authorized live provider/OpenCrawl
trials. Do not replace old tags/assets, repeat completed gates or substitute
local/cross-built/older evidence for actual published native execution.

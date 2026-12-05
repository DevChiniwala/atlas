# Release acceptance audit

Updated 2026-12-05. The [previous audit](handoffs/2026-12-05-pre-beta2-RELEASE_AUDIT.md)
retains historical checkpoints. PASS means the stated scope was actually checked;
it does not mean arbitrary projects, languages or providers are supported.

## Current security replacement gate

Source remediation/versioning is integrated through PR #35 at89dda699, with
all nine final-head checks passed and tested/merged tree equality verified.
The exact-master tag workflow 47467657185 passed all four checks and publisher;
release 469970584 is public. All eight actual downloads/checksums/attestations and
the actual 238-component SBOM validate. Native run 47471038060 passes all five
targets, 15 checks each, with original result digests/source/timing verified.
Site version 5 is deployed from d7b0080d and actual anonymous QA passes all 97 hashes,
five headers,12 routes/themes/mobile/downloads/dashboard and enforced CSP control.
The original beta.1
runtime remains affected by the disclosed advisory. Historical functional
native/provenance results do not clear that dependency or prove beta.2 execution.
See [security update](SECURITY_UPDATE_2026-12-05.md).

## Section 20 evidence

| Criterion | Observed evidence / practical limit | State |
|---|---|---|
| Clone and build | Actual clean89dda699 clone/build/doctor/offline demo, five local clean-provenance builds and exact-source published artifacts | PASS |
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
| Responsive website/dashboard | Locked V2, themes, local/fixture states, graph and jobs; Site version 5 actual 97 hashes/five headers/12 routes and blocked-inline control; public tokens cleared/zero API calls | PASS beta.2 hosted |
| Current-source CI | PR #35 all nine PASS; tag47467657185 all four source checks/publisher PASS; ops follow-up final-head PR #36 checks separate | PASS released source; follow-up CI tracked in PR |
| Reproducible benchmarks | 24 labeled synthetic fixtures, real Git/path/compiler/approved-container outputs; no agent productivity claim | PASS synthetic |
| Third-party notices | Source audits, original license texts, Next bundled notices and browser notice artifact | PASS audit; not legal certification |
| Accurate docs/status | Current concise records with intact historical archives; final publication facts still require observed outputs | IN PROGRESS |

## Remaining external and production limits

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

Finish PR #36 final-head checks and normal integration. Release/native/hosted
proof is already recorded. Do not retag/redeploy for documentation, replace
beta.1 assets or relabel old/native/candidate results as beta.2.

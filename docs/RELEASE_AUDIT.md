# Release acceptance audit

Updated 2026-12-10. The [previous audit](handoffs/2026-12-05-pre-beta2-RELEASE_AUDIT.md)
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
| Current-source CI | PR #35 all nine PASS; tag47467657185 source checks/publisher PASS; PR #36 and #37 final-head and post-merge runs PASS. Observed master3ae8422 run47504114008 passes all four required jobs | PASS observed source; documentation follow-up CI tracked in its PR |
| Reproducible benchmarks | 24 labeled synthetic fixtures, real Git/path/compiler/approved-container outputs; no agent productivity claim | PASS synthetic |
| Third-party notices | Source audits, original license texts, Next bundled notices and browser notice artifact | PASS audit; not legal certification |
| Accurate docs/status | README, website/deployment and status records match public beta.2 / Site version 5; historical private-preview records retained. Release metadata/eight asset digests and anonymous HTTP availability rechecked 2026-12-06 | PASS published-state review; no live-provider claim |

## Remaining external and production limits

Launch hardening requires explicit manual native-release inputs, pins PR checks
to beta.2, and integrates support templates/current policy fixes. PR #41 merged
normally at d4693be after all nine jobs passed; tested and merged tree23248ebc
match. Actual five native reports were downloaded and source/digest-bound.
See evidence/pr41-integration.json; this does not publish a runtime replacement.

The beta.3 candidate fixes reproduced Codex inherited-pipe hangs and ignored
linked CLI versions, and pins Go1.27.5 / Node22.24.0 security releases. Final local
race16 packages/205 pass records (four no-image skips), vet, Node139, web12/a11y9,
five cross-builds, Windows15-check package and nonroot WSL7-check archive pass.
Actual source/log/tool/archive identities: evidence/runtime-hardening-local.json.
Final-head CI and the new verifier image execution remain separate gates.
No beta.3 tag/archive/hosted execution is claimed. The new release, actual eight
assets/provenance/SBOM, five native archives and existing Site QA remain gates.
See [the runtime update](RUNTIME_UPDATE_2026-12-10.md).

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

PR #41's normal integration and nine relevant PR checks are complete. Finish the
runtime candidate's current-head CI and normal integration, then
its new release/native/hosted gates. Existing beta.2/Site5 proof remains dated
historical publication evidence. Optional real provider/OpenCrawl trials still
need the separate approval/endpoint. Do not replace either prior tag/assets or
relabel local, old or cross-built results as actual beta.3 native execution.

# Release acceptance audit

Updated 2026-12-05. The [previous audit](handoffs/2026-12-05-pre-beta2-RELEASE_AUDIT.md)
retains historical checkpoints. PASS means the stated scope was actually checked;
it does not mean arbitrary projects, languages or providers are supported.

## Current security replacement gate

Source remediation/versioning is integrated through PR #35 at89dda699, with
all nine final-head checks passed and tested/merged tree equality verified.
The exact-master tag workflow47467657185 passed all four checks and publisher;
release469970584 is public. All eight actual downloads/checksums/attestations and
the actual238-component SBOM validate. Native run47471038060 passes all five
targets15 checks each, with original result digests/source/timing verified.
Site5 is saved and awaits deployment; Site4 remains live. The original beta.1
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
| Responsive website/dashboard | Locked V2, themes, local/fixture states, graph and jobs; Site4 actual97 hashes/five headers/normal zero CSP errors and blocked-inline control | PASS beta.1 hosted; beta.2 PENDING |
| Current-source CI | PR #35 all nine checks PASS on09b5696, normal89dda699 merge has identical tree; tag CI remains separate | PASS integrated source |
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

Collect five matching native published-archive results from47471038060.
Only then promote the same public Site and repeat actual byte/header/browser
checks. Update HANDOFF.md and IMPLEMENTATION_STATUS.md from those measured facts.
Never replace beta.1 assets or relabel an old/native/candidate result as beta.2.

# Release acceptance audit

Updated 2026-12-16. PASS covers only the evidence stated in each row.
This is an early beta. **Avoid `atlas prune` on beta.4, even with `--dry-run`.**
The published binaries lack the source fixes in [#52](evidence/pr52-ci-verified.json)
and [#53](evidence/pr53-ci-verified.json). [Pre-publication audit](evidence/pre-beta4-publication-archives.json)
retains dated states.

## Current beta.4 evidence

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

## Section 20 map

| Criterion | Evidence and limits | State |
|---|---|---|
| Clone/build | Fresh exact 619f3e4 anonymous clone and 16 build/preparation commands; five clean packages | PASS |
| Doctor | Actual tool/client capability checks; auth status is not live-provider proof | PASS scoped |
| Offline preflight | No model/network key; Git-clean AuthResponse cross-file break and compatible control | PASS |
| Combined checks and textual denials | Tag Linux CI real individual PASS/combined FAIL and compatible PASS; textual blockers deny landing | PASS fixtures |
| Exact tree and missing checks | Tree/input/policy/image-bound receipts; missing checks NOT_VERIFIED; no host fallback | PASS |
| Stale receipts and staging CAS | Branch/target/policy/entitlement denials; expected-old-OID update | PASS tests |
| Protected main | Normal authorized PR merges; strict required checks/admin enforcement | PASS stated scope |
| Adapters/config preservation | Opt-in installs/uninstalls, fake streams and metadata; no paid calls | PASS mock; live UNVERIFIED |
| Optional OpenCrawl | Discovery/schema/failure/injection/consent/ambiguous-delivery mocks; no endpoint | PASS mock; real UNVERIFIED |
| Sensitive history defaults | Capture/upload off, bounded metadata/redaction and explicit consent | PASS scoped |
| Website/dashboard | [Site 8](evidence/site8-integrity.json) 100 hashes and five headers, [12 routes and fixture isolation](evidence/site8-hosted.json) | PASS hosted |
| Source CI | [PR #55](evidence/pr55-ci-verified.json) passed four jobs and [five native upgrades](evidence/pr55-native-verified.json). [Server](evidence/job-inputs-local.json) and [dashboard](evidence/dashboard-local.json) changes have separate local results. | See per-revision results |
| Benchmarks | 24 labeled synthetic cases, actual Git/path/compiler/container outputs; no real-agent productivity claim | PASS synthetic |
| Licenses/notices | Dependency inventory, original texts, bundled/browser notices retained | PASS audit scope |
| Accurate docs/status | Versioned beta.4, native, Site 7 and Site 8 records | PASS stated scope |

## Corrective beta rehearsal

The [Windows checkout](evidence/pr55-clean-install.json) completed 17 commands.
[PR #55](evidence/pr55-native-verified.json) verified five published archives
and upgraded disposable beta.4 ledgers using source tree `b532834` on Linux
and macOS x64/ARM64 and Windows x64. Each retained the original ledger and
receipt, refused two invalid lookups and two landing attempts, and preserved
the refs. Schema 1–3 tests use historical definitions and synthetic data.
Repeat the [release checks](BETA_RELEASE_RUNBOOK.md#rehearse-an-upgrade-from-beta4)
with the actual corrective release.

## Remaining work

Follow the [quality plan](QUALITY_PLAN.md) for a corrective release. Keep
the existing artifacts and hosted revision until a replacement is separately
approved and verified. The Node 26 and TypeScript 7 upgrade PRs closed with
compatibility gaps.
Authenticated providers await separate cost approval; OpenCrawl awaits a real
endpoint. No paid call/history upload/board write/announcement occurred. Owner
notification monitoring is already confirmed.

SQLite coordination is single-host; hooks/claims/tasks are advisory. Containers
provide defense in depth; root handles are not same-privilege filesystem
transactions. Unsupported analysis stays UNKNOWN and missing execution
NOT_VERIFIED. Hashes are not signatures. Cross-machine/language extensions,
real-agent effectiveness and independent security/accessibility certification
remain unverified. Prior tags/assets remain unchanged, including beta.1's advisory.

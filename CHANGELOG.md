# Changelog

## Unreleased — policy setup and upgrade checks

- `atlas demo --text` and `pnpm demo --text` show both actual fixture
  outcomes, the affected caller and the missing-check decision. JSON remains
  the default.
- `config explain` shows the approval state, required check budgets and
  local image availability in JSON or text. `doctor` skips remote Docker
  endpoints. Neither command starts a verification.
- `config validate` and denied approvals leave fresh ledgers uninitialized.
  Repeating `init` reports existing approval. The optional `--expect` flag on
  `config approve` rejects a changed fingerprint before a write.
- The dashboard links to the [setup guide](docs/PROTOCOL.md#diagnose-and-approve-a-policy).
  Maintainers can exercise an [upgrade from beta.4](docs/BETA_RELEASE_RUNBOOK.md#rehearse-an-upgrade-from-beta4)
  on a disposable ledger with a matching archive.

## Unreleased — retention and dashboard reliability

- Review the two branches from a preflight, recheck policy and head changes,
  approve a single verification and reopen jobs or saved receipts from the
  dashboard. A changed candidate stays visible even if its checks pass.
- Follow graph dependencies and verification coverage across pages. Session
  and symbol cards now fit narrow screens. Inactive pages pause background
  ledger refreshes. The public fixture stays separate from local projects.
- Keep Site 8's terminal checks separate from the unpublished Product Lab.
  The [public evidence](docs/evidence/site8-hosted.json) supersedes Site 7.

- Receipt display, API summaries, graph coverage, board planning and staging check the stored
  receipt ID and digest. Lookup leaves fresh projects uninitialized.

- `doctor`, `preflight`, `verify` and `receipt show` support concise `--text`
  reports. JSON remains the default. Branch inspection matches exact names.
- Git reads immutable blobs in bounded batches and checks content against the
  recorded object ID. See the [local measurements](docs/BENCHMARKS.md#snapshot-reader).

- Cleanup previews eligible events and unreferenced facts. Existing cleanup
  scripts must now pass `--apply` deliberately. The landing journal survives
  cleanup and a failed audit write rolls back the deletion.
- Preflight reads available ledger history without initializing or upgrading
  the database. The CLI rejects misplaced consent flags before dispatch.
- Product Lab sample links stay isolated from a saved local workspace. All six
  dashboard sections fit on phones. Website signup remains disabled by default.

## Unreleased — reviewed homepage and README

Review PR48/49 together: terminal-led responsive homepage, self-hosted Geist1.4.2
with original OFL notice, themed README SVGs and factual CLI/sandbox guides. Fix
all stale headline consumers and actually apply/test the font. Label terminal
illustrations, require configured policy approval and use distinct compatible
control refs. Close unsupported Node26/TS7 proposals and exclude automatic major
updates until migration is reviewed. This does not replace beta.4 or deploy Site8.

## 0.1.0-beta.4 — 2026-12-11

Published from 619f3e4 after normal PR44/45/46 integration. Tag 48770868495
passes all five jobs; all eight actual assets/checksums/attestations pass, with
structural 238-component SBOM validation (format assertions off). Native
48776395204 passes all five published archives and both CLI version spellings.
Site version 7 passes actual anonymous byte/header/browser checks. Proof is under
docs/evidence/beta4-*. Existing tags/assets remain intact.

Confine policy initialization using root-relative handles and reject observed
symlink/junction aliases before ledger initialization. Preserve existing regular
policy content; new policies remain incomplete and unapproved. Match React and
ReactDOM19.3.1, retain supported Node22 typings and TypeScript6.0.3, update
Playwright1.65.2, group future React proposals and retain dependency notices.
Add locally verified README diagrams using the approved existing brand asset.

Add task lifecycle updates and focused CLI command files. Review fixes
clock-independent transition lineage, atomic event rollback, private API query
diagnostics and task error exits. Correct contributor/API/setup examples. These
changes are included in the verified beta.4 packages.

Promote native PR compatibility to the verified beta.4/source 619f3e4 pair, preserve
explicit manual inputs and record actual release/native/Site version 7 proof. This ops/docs
change does not create another runtime tag or modify existing release assets.

## 0.1.0-beta.3 — 2026-12-10

Published from 83f4d80 through tag workflow 48635198699. All eight actual downloads,
checksums and exact-source attestations pass; actual 238-component SBOM passes
structural CycloneDX 1.6 schema (format annotations not asserted). Native 48642936020
passes all five actual archives, 15 logical checks/14 commands each, including
both CLI versions. Site version 6 deployed2026-12-11 with actual 97-asset/header/12-route/
browser/CSP-control QA. Dated proof is under docs/evidence/beta3-*.

Bound inherited Codex output pipes on
cancellation, parent exit and malformed JSON; incomplete/forced-closure runs
project failed sessions. Read the linker's CLI version and test both spellings
in a compiled fixture and extracted native package. Pin Go 1.27.5 for local/CI/
release builds and the checksum-pinned verifier builder following the December8
standard-library security fixes. Pin supported Node 22.24.0 and its verifier image
after the Node security release; align installation/WSL/native instructions.
Preserve earlier release assets and proofs.
Offline regressions and actual source/release/native/Site proofs are separately
recorded; their scopes must not be conflated. Detached descendants and remote requests are not covered
by the I/O bound; no live-provider success or quota refund is claimed.

Native published-release verification now requires an explicit tag and source
SHA before Git/network access. Manual dispatch has no release default; PR checks
pin beta.2. Historical beta.1 identity and assets remain immutable. The security
policy reflects public beta status and confirmed inbox monitoring. Repository
issue forms and a PR template integrate the existing Claude contribution with
sanitized reproduction/evidence guidance. These are source/tooling changes,
not a new runtime release or live-provider verification.

Version-bound hosted integrity proofs with bounded local reads, path/hash/count
validation, refused unexpected redirects and stale-success invalidation. A current
manifest is separate from retained historical manifests. Concise handoff/status/
audit files retain exact prior-document archives; PR #36 tracks integration.

## 0.1.0-beta.2 — 2026-12-05

Published from 89dda699 with all eight actual downloads/provenance verified and
the 238-component SBOM schema validated. Run 47471038060 verifies all five native
published targets, 15 checks each. Site version 5 from d7b0080d passes all 97 asset hashes and
headers, HTTP controls, enforced CSP denial, 12 routes/themes/mobile and
public dashboard isolation. These are early-beta results, not live-provider or
independent security certification. Actual beta.2 evidence is under docs/evidence.

Pin cross-spawn7.1.2 for GHSA-w3gc-668g-rf8f and the Windows batch-path correction;
patch only affected minimatch11.x to11.0.10 for GHSA-3924-r96c-gp9w. Existing
beta.1 downloads are unchanged; beta.2 is the separately verified replacement.

Public Site version 4 now serves the original static export with five security
headers, per-document script-hash CSP and no-transform payload integrity. Live
checks verify all 97 asset hashes, HTTP behavior and blocked unapproved inline
JavaScript, with zero normal CSP violations or dashboard API requests.

Actual v0.1.0-beta.1 packages now pass 15 native static checks each on Linux
AMD64/ARM64, macOS Intel/ARM64 and Windows AMD64, with pinned download/provenance
and source-bound CI artifact verification. The beta tag/assets are unchanged;
authenticated model/OpenCrawl interoperability remains separately unverified.

## 0.1.0-beta.1 — 2026-12-04

Published from dd0e5cdd89164aebbe5439adc984664d5adc9604 after the complete
Linux/macOS/Windows/security workflow passed. Five runtime archives, checksums,
manifest and CycloneDX SBOM are published with GitHub build provenance. All eight
assets were downloaded anonymously and their attestations verified against the
exact repository, workflow, tag and source digest. See beta-release-verification
and beta-release-sbom evidence. Other architectures remain cross-built where
native execution has not been demonstrated; real provider/OpenCrawl accounts
remain unverified. This is an early beta, not a production security certification.

Intent publication now refuses unavailable/corrupt claim storage with private
error and exit 4. Portable snapshot/import validation covers additional reserved
device aliases; snapshot names must be valid UTF-8 without control characters.
Validation patterns are compiled once. All original PR #11 findings have current
dispositions in docs/reviews/2026-12-03-review-resolution.md; CI/review gates remain.

Deprecated the legacy JavaScript `postRisk`, `postVerification` and `enrichTask`
callbacks: they now return local refusals without network access or caller
payloads. Use the explicit `atlas context` and `atlas board` consent workflows.
The supported Go CLI/REST/MCP contracts and explicit search client are unchanged.

Initial original ATLAS implementation: isolated Git candidates, TypeScript contract analysis, SQLite ledger, approved Docker verification, receipt-bound staging CAS, advisory coordination, agent metadata adapters, read-only MCP/OpenCrawl integrations, local dashboard and labeled website demo. Includes deterministic fixture benchmarks and local execution evidence. Not a release candidate; see implementation status for incomplete functionality.

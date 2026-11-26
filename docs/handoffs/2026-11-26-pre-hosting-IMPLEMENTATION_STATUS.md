# Implementation status

Updated 2026-11-26. **Development build; the complete Section 20 release contract
is not declared complete.** Website/dashboard and packaging PRs #3/#4 are merged
into private master at bd46302. Master CI 45763131656 passed all three platforms.
Current unmerged work: codex/release-readiness, implementation dfcf275,
[PR #5](https://github.com/DevChiniwala/atlas/pull/5) (current head/checks on the PR). [HANDOFF](../HANDOFF.md) records
ownership, exact integration state and next steps.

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
| Website / dashboard | Local scope implemented | Locked V2, guides, labeled simulation, real preflight/graph/receipt/job displays, themes/accessibility. This batch adds tested publication metadata; no public host configured |
| Benchmarks | Limited deterministic corpus | 20 synthetic cases with raw outputs; no real-agent productivity claim |
| Packaging | Verified development packages | Master native Linux amd64/macOS arm64/Windows amd64; five checksum-verified targets. WSL2 native master-package static and Docker smoke passed; remaining architectures cross-built only |
| Release / external work | Partial / awaiting inputs | New batch CI/review, hosting authorization/project/domain, live providers/OpenCrawl, signing/publication and further native architecture evidence remain separate gates |

## Current batch evidence

- `node scripts/check.mjs`: 11 Go packages, vet/build, 40 Node tests and Next static
  export/typecheck passed. Initial Docker skips were followed by explicit-image
  verification package tests passing (readiness-verification-tests.txt). One
  multiple-merge-base test is Git-version dependent and locally skipped.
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

The user has been asked for hosting/domain/deployment authorization, minimal
provider-call quota approval and the actual OpenCrawl endpoint/auth variable name.
Continue local work independently; do not treat silence as approval. Real board
writes and automatic context enrichment are not complete. No signed/public
release, formal WCAG/physical-device certification or field performance claim.
GitHub master was observed without server branch protection; no setting changed.
The controlled ATLAS staging gate does not prevent same-user direct Git bypass.

Next milestone: pass current branch CI and review, then perform the explicitly
authorized deployment/provider checks when the required inputs arrive. Detailed
criterion map: [RELEASE_AUDIT](RELEASE_AUDIT.md). Earlier records are in
[history](handoffs/2026-11-26-pre-readiness.md).

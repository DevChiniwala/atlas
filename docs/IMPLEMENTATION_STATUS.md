# Implementation status

Updated 2026-11-25. **Development build; Section 20 is not fully satisfied.** Evidence is local, not a claim that remote CI or a public release passed.

| Area | State | Implemented / remaining |
|---|---|---|
| CLI / Git | Implemented | init, doctor (provider version probe), status, isolated merge-tree, immutable snapshots, JSON exits, inspect (branch graph view), graph (affected/stale/coverage queries), prune (retention policy with --older-than); cross-platform build (`scripts/build.mjs` with SHA256 checksums); standalone packaging (`scripts/package.mjs`: 5-platform archives with SHA256SUMS) |
| TypeScript | Restricted slice implemented | Compiler symbols, references, contract changes and candidate diagnostics; external packages and complex configurations yield UNKNOWN |
| Ledger | Implemented | SQLite WAL, numbered migrations (v3: graph tables), idempotent events, immutable receipts, policy approvals, snapshot facts; retention policy (Prune: deletes old non-critical events, orphan facts) with unit test |
| Verification / landing | Implemented | Explicit approval, pinned image, bounded nonroot offline container, receipts bound to tree/OIDs/policy, stale refusal, staging transactional CAS; landing journal reconciliation and repository-scoped expired-container recovery; explicit expired scratch cleanup; adversarial tests (Unicode paths, injection attempts, flag dangles, prune args, cancelled context during snapshot, submodule rejection, multiple merge base rejection) |
| Coordination | Implemented | Tasks, versioned intents, advisory leases, epochs, clock rollback fencing; deterministic advisory intent-conflict query; lease-bound authorization (active non-expired claim blocks other agents' intents) with unit test |
| Agent adapters | Partial | Claude metadata hooks and reversible local settings merge; Codex explicit JSONL wrapper; fake subprocess lifecycle/privacy/duplicate tests pass; authenticated providers unverified |
| ATLAS MCP | Implemented | Real SDK stdio status/preflight/verify tools; verify requires pre-approved policy, not read-only annotated, 10-minute timeout; argument injection rejected; 16/16 MCP tests pass |
| OpenCrawl | Partial | Runtime discovery, conservative schema mapping, bounded TLS transport, untrusted redacted search, mocks; doctor reports verified/unverified/not-connected status from persisted connection state; board posting module (`board.mjs`: postRisk, postVerification, enrichTask, attachDecisions) with 5 mock tests; preflight enriched with stale decisions from graph; board posting gated behind explicit authorization; real deployment verification remains |
| Temporal graph | Implemented | Sessions, changesets, typed symbols/edges/decisions in SQLite graph tables; PopulateFromVerification extracts analyzer evidence into graph; AffectedAgents, StaleDecisions, ReceiptCoverage queries; decision supersede on signature change; idempotent population; CLI `graph affected/stale/coverage` and `inspect --branch`; API endpoints `/api/v1/graph`, `/api/v1/graph/affected`, `/api/v1/graph/stale`, `/api/v1/graph/coverage`; resource-scoped API: `/api/v1/tasks`, `/api/v1/agents`, `/api/v1/changesets`, `/api/v1/decisions`; 12 unit tests covering migration safety, population, all 3 queries, staleness, compatible evolution, disconnected agents, missing evidence, idempotency, and full graph view |
| Web / dashboard | Partial | Static Next export, themes, responsive labeled demo, real ledger, authenticated asynchronous verify/cancel API; accessibility smoke test (`scripts/a11y-smoke.mjs`: h1, alt attrs, skip-link, lang, button names, focus styles, theme toggle); full browser/platform matrix remain |
| Benchmark | Synthetic slice implemented | 20 deterministic cross-file cases, raw sources/OIDs/timings; no general real-agent performance claim |
| Release | Partial | Pinned dependencies, installed Windows dependency notices, CI workflow, cross-platform build with SHA256 checksums, standalone packaging archives; no remote CI execution, macOS/WSL native validation, signed artifacts or published release |

## Evidence and reproduction

- `docs/evidence/benchmark.json`: 20 cases; 10 expected breaks detected, 10 compatible controls, zero unknowns in this limited corpus. One timing sample per case. Run `pnpm bench`.
- `docs/evidence/offline-demo.json`: actual Docker checks, separately green inputs, incompatible combination FAIL and compatible combination PASS. Exact image/tree/commit/policy/check records. Run `scripts/demo.mjs` with `ATLAS_TEST_IMAGE` as documented in README.
- `docs/evidence/web-smoke.json` and PNGs: real headless Chrome desktop/mobile, themes, toggle, ledger, keyboard skip link, authentication. Run `node scripts/web-smoke.mjs` after the container demo and web build.
- Go tests cover Git conflicts/dirty preservation, ledger idempotency, claim fencing, provider privacy/settings, API authorization, receipt tampering/staleness and concurrent landing CAS. Some landing unit tests use **synthetic receipts solely for preconditions**, not as execution evidence.
- Node tests cover compiler positive/negative/unknown cases, real stdio MCP, and mocked OpenCrawl schema/auth/rate/timeout/size/injection cases.
- `node scripts/check.mjs` captures exact local commands/results in `docs/evidence/checks.json`. Workflow definitions are not remote CI evidence.

## Remaining release work

Protocol schemas include 6 graph entity definitions with validation tests. Resource-scoped API routes close the spec gap. OpenCrawl board module is wired but gated behind authorization. Remaining: real OpenCrawl deployment verification, multi-platform release packaging, and the Section 20 audit. Do not mark all acceptance criteria satisfied.

No credentials are required for continued local development. Real provider/OpenCrawl tests need a configured service and explicit authorization for any paid operation. Publishing/pushing/deployment has not been authorized.

## Latest verification checkpoint

- Local source checkpoint: `799c53e5a03dbda2aa72c14a2d73a16d3ae4528f`. A fresh clone at `D:\OpenSource\repositories\atlas-clean-799c53e` installed dependencies with `pnpm install --offline --frozen-lockfile --ignore-scripts` (zero downloads), then passed Go tests/vet/build, 13 Node tests, Next build, doctor and the offline demo. Exact outputs: `docs/evidence/clean-clone-checks.json`. Subsequent coordination/API hardening is tested separately and is not covered by that earlier clone hash.
- `docs/evidence/container-tests.txt`: real nonroot/network-disabled/read-only-root checks, failing command, missing executable, timeout, cancellation, bounded/redacted logs, and missing Docker refusal passed. Command: `go test -v -count=1 ./internal/verification -run 'TestContainerDenialsAndIsolation|TestMissingDockerNeverFallsBackToHost'` with explicit `ATLAS_TEST_IMAGE`.
- `docs/evidence/linux-race-tests.txt`: `docker run --rm --mount type=bind,src=<checkout>,dst=/src,readonly --workdir /src golang:1.27.1 go test -race -count=1 ./...` passed. This is Linux-in-Docker unit/race evidence, not native macOS/WSL release validation.
- Browser smoke now includes explicit verification job submission and cancellation (12 checks, zero page errors).
- Regression tests exposed and fixed an `io.Copy` fast-path bypass of output limits and concurrent Windows Git-object publication. These failures are not being counted as passing evidence; the stored container log is the passing rerun.
Recovery tests now exercise dry-run versus apply, mismatched targets, idempotency, real expired-container removal, and cross-repository exclusion. Recovery does not mutate refs or claim an interrupted Git transaction succeeded.

Protocol v1 now includes tested policy/report/receipt JSON schemas. Full entity/event/graph schemas remain incomplete. Recovery approval is logged before cleanup, and recovery only records observations or removes explicitly owned expired containers.

Owned scratch recovery now validates canonical temporary-root containment, matching repository markers, expiry, and nonsymlink paths. Symlink and outside-root denial tests are included. This is explicit recovery, not a background reaper or a same-user privilege boundary.

## 2026-11-25 session evidence

- `docs/evidence/checks.json`: Go tests/vet/build, 16 Node tests (all passing, no skips) and production Next build passed. The recorded run explicitly supplied the local verifier image.
- `docs/evidence/core-final.json`: final `go test -v -count=1 ./...` passed all nine Go packages, including real container isolation/recovery and Windows scratch symlink-denial tests; no skips. Landing consistency cases reject mismatched image, argv and UNKNOWN static verdict despite a syntactically PASS receipt.
- `docs/evidence/agent-final.json`: subsequent capability correction passed the agent package; native intent capability is false for both providers. Binary rebuilt successfully.
- `docs/evidence/linux-race.json`: reproducible Linux race runner and exact results. Run `node scripts/linux-race.mjs`.
- `docs/evidence/web-smoke.json`: 12 real Chrome checks passed with no page errors. Final container demo still records separately green branches, incompatible FAIL, compatible PASS and controlled landing.
- `atlas recover` and `atlas recover --apply` were exercised against the generated compatible fixture: empty pending attempts/resources, no refs modified, explicit approval/outcome journaled.
- Dependency inventory remains 132 installed packages with preserved notices and no missing notice entries; cross-platform release inventories remain required.

Temporal graph, decision lineage, protocol schemas, coordination hardening, MCP verify, OpenCrawl board module, resource-scoped API, and adversarial tests are all implemented. Remaining release work: real OpenCrawl deployment verification, cross-platform release packaging with signed artifacts, and authorized remote CI/publication. None of those is being claimed complete.
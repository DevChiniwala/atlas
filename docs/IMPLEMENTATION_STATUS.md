# Implementation status

Updated 2026-11-24. **Development build; Section 20 is not fully satisfied.** Evidence is local, not a claim that remote CI or a public release passed.

| Area | State | Implemented / remaining |
|---|---|---|
| CLI / Git | Partial | init, doctor, status, isolated merge-tree, immutable snapshots, JSON exits; inspect, richer help and packaging remain |
| TypeScript | Restricted slice implemented | Compiler symbols, references, contract changes and candidate diagnostics; external packages and complex configurations yield UNKNOWN |
| Ledger | Partial | SQLite WAL, numbered migrations, idempotent events, immutable receipts, policy approvals, snapshot facts; full normalized model and retention remain |
| Verification / landing | Partial | Explicit approval, pinned image, bounded nonroot offline container, receipts bound to tree/OIDs/policy, stale refusal, staging transactional CAS; crash reconciliation and exhaustive adversarial cases remain |
| Coordination | Partial | Tasks, versioned intents, advisory leases, epochs, clock rollback fencing; cross-agent contradiction rules and lease-bound authorization remain |
| Agent adapters | Partial | Claude metadata hooks and reversible local settings merge; Codex explicit JSONL wrapper; authenticated providers and full subprocess coverage unverified |
| ATLAS MCP | Partial | Real SDK stdio status/preflight; approved verification tool remains |
| OpenCrawl | Partial | Runtime discovery, conservative schema mapping, bounded TLS transport, untrusted redacted search, mocks; board posting, task enrichment and real deployment verification remain |
| Temporal graph | Partial | Snapshot-bound symbols/dependencies and dashboard view; decision invalidation, lineage and agent-impact queries remain |
| Web / dashboard | Partial | Static Next export, themes, responsive labeled demo, real ledger, authenticated asynchronous verify/cancel API; full accessibility and browser/platform matrix remain |
| Benchmark | Synthetic slice implemented | 20 deterministic cross-file cases, raw sources/OIDs/timings; no general real-agent performance claim |
| Release | Partial | Pinned dependencies, installed Windows dependency notices, CI workflow; no remote CI, macOS/WSL release validation, signed artifacts or published release |

## Evidence and reproduction

- `docs/evidence/benchmark.json`: 20 cases; 10 expected breaks detected, 10 compatible controls, zero unknowns in this limited corpus. One timing sample per case. Run `pnpm bench`.
- `docs/evidence/offline-demo.json`: actual Docker checks, separately green inputs, incompatible combination FAIL and compatible combination PASS. Exact image/tree/commit/policy/check records. Run `scripts/demo.mjs` with `ATLAS_TEST_IMAGE` as documented in README.
- `docs/evidence/web-smoke.json` and PNGs: real headless Chrome desktop/mobile, themes, toggle, ledger, keyboard skip link, authentication. Run `node scripts/web-smoke.mjs` after the container demo and web build.
- Go tests cover Git conflicts/dirty preservation, ledger idempotency, claim fencing, provider privacy/settings, API authorization, receipt tampering/staleness and concurrent landing CAS. Some landing unit tests use **synthetic receipts solely for preconditions**, not as execution evidence.
- Node tests cover compiler positive/negative/unknown cases, real stdio MCP, and mocked OpenCrawl schema/auth/rate/timeout/size/injection cases.
- `node scripts/check.mjs` captures exact local commands/results in `docs/evidence/checks.json`. Workflow definitions are not remote CI evidence.

## Remaining release work

Finish failure/crash reconciliation, provider subprocess and API job integration tests, full model/protocol schemas, broader temporal coordination, then clean-clone platform packaging and the Section 20 audit. Do not mark all acceptance criteria satisfied.

No credentials are required for continued local development. Real provider/OpenCrawl tests need a configured service and explicit authorization for any paid operation. Publishing/pushing/deployment has not been authorized.

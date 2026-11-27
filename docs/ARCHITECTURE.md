# Architecture

Optional board delivery is separate from verification: generated receipt metadata
is previewed offline, prepared by read-only schema discovery, and published only
after exact-payload/workspace consent and an atomic SQLite reservation. The shared
MCP transport is endpoint-pinned and avoids remote schema compilation. Ambiguous
dispatch is fenced locally, not retried; external delivery and local state cannot
be one transaction. A board ACK never enters landing authorization. See decision
14 and BOARD_NOTIFICATIONS.md; core ledger v4/API contracts remain unchanged.

Optional task context is a separate opt-in path: preview a query/snapshot/connection
fingerprint, explicitly accept sharing, discover a bounded read-only MCP search,
normalize untrusted snippets and atomically retain typed context rows plus metadata
events. The additive context projection has its own v1 migration; core ledger v4
is unchanged. Cached preflight attachment makes no network calls and does not feed
the deterministic verifier/landing policy. See OPENCRAWL.md and decision 13.

Dependency import is outside analysis/verification: the Go CLI explicitly reads
a selected local root through os.Root, previews hashes and publishes a new bounded
type/config/notice snapshot only when the preview is accepted with --apply/--expect.
It neither changes tsconfig nor overlays host bytes into the compiler. Review and
commit its regular files; native TS resolution and exact-tree container execution
then consume identical Git content. Capture hashes are provenance, not signatures
or legal certification. See DEPENDENCY_IMPORT.md and decision 12.

The Go CLI owns Git snapshots, policy authorization, SQLite persistence, coordination and landing. Native Git computes merge candidates in a private bare object database with a read-only alternate pointing to source objects. It does not merge into the active worktree. The trusted Node worker reads virtual source snapshots with the TypeScript Compiler API and returns deterministic compiler/contract evidence; it never executes project plugins.

Analyzer v5 resolves repository-root JSON config inheritance and file selection
through a closed virtual filesystem. Local aliases use the compiler resolver;
config hashes and root/program file lists accompany each state. Compiler library
declarations are the only host reads. Referenced solutions use a bounded local
project graph and fresh in-memory compiler outputs; no build cache or tracked
declaration output proves freshness. Consumer edges disclose compiler binding,
declaration hashes and unique declaration-name mapping back to original source.
Ambiguous mappings, unavailable snapshot packages and other unsupported inputs remain
UNKNOWN. See TYPESCRIPT_ANALYZER.md.

Snapshot-provided configuration and type packages use the compiler's resolver,
with no host installation reads or registry access. Selected package names,
versions and scoped TypeScript/JSON hashes join the state evidence and changeset
fingerprint. Inconsistent copies with the same identity, unavailable declarations
and untyped static module bindings remain UNKNOWN. The verifier receives the same
Git tree, so it cannot silently substitute a different host dependency install.

Verification streams a binary-safe manifest and Git blobs into a tmpfs in one disposable, pinned Linux Docker container. A trusted Go runner materializes Git executable modes and compares tracked bytes/types/modes before and after approved argv execution. The host receives structured control responses separately from bounded check logs. No Git metadata, host credentials, Docker socket or host directories are mounted. Results bind input OIDs, tree OID, input manifest, execution profile, policy hash and image identity. Landing re-derives those preconditions and uses a Git transaction to verify both input refs and compare-and-swap staging. Local SQLite receives receipt, event and graph projection in one transaction. An event write after the ref transaction is not atomic across Git and SQLite; a durable pre-CAS attempt journal supports explicit reconciliation of observed matching targets. Recovery never infers that an interrupted transaction succeeded merely from a missing event.

The local API projects that ledger and owns bounded asynchronous verification jobs. The Next.js export is static, independently hostable and has no backend upload service. Hosted marketing pages cannot access local code. The local dashboard needs the launch token to read project state or start verification. Agent adapters and optional remote MCP text are untrusted evidence sources; neither controls authorization.

The Temporal Change Impact Graph uses the shared verification persistence path for CLI, API jobs and MCP. Analyzer v2 emits exact enclosing declaration identities, including private functions and explicit module scope. Projections retain snapshot SHA and analyzer provenance; old rows keep unknown provenance. Normalized provider events project real sessions using Git's validated worktree/ref/commit. Matching observed branch heads receive their own branch graph. A changed observed head excludes the old graph from active dependency queries until reanalysis. These are last-observed sessions, not liveness or completeness guarantees.

Decisions use actual contract path/name/signature, and record UNKNOWN for incomplete verification. New observed candidate signatures mark prior decisions potentially stale without deleting lineage. Failed/incomplete receipts provide evidence but do not appear as passing receipt coverage. Graph projection failure rolls back the entire receipt transaction; it cannot silently leave CLI/API data divergent. Projection is verification-driven; there is no background filesystem watcher. Preflight reports are enriched with existing stale decisions when a ledger is available.

OpenCrawl is an optional MCP-based integration. The client discovers tools via bounded paginated MCP, validates search schemas, and redacts secrets from results. The board module (`board.mjs`) provides `postRisk`, `postVerification`, `enrichTask`, and `attachDecisions` functions. Board posting is structurally implemented but gated behind explicit authorization — no messages are sent without user opt-in. Search results are always tagged `trust_level:'untrusted'` and never grant integration approval.

SQLite WAL is single-host storage, not distributed consensus. Claims are advisory and fenced by epochs; lease-bound authorization blocks intents from non-holders on actively claimed scopes. Multi-machine coordination is future work.

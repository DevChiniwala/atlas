# Architecture

The Go CLI owns Git snapshots, policy authorization, SQLite persistence, coordination and landing. Native Git computes merge candidates in a private bare object database with a read-only alternate pointing to source objects. It does not merge into the active worktree. The trusted Node worker reads virtual source snapshots with the TypeScript Compiler API and returns deterministic compiler/contract evidence; it never executes project plugins.

Verification materializes committed files in a disposable directory and runs approved argv inside a pinned local Docker image. No Git metadata, host credentials, Docker socket or other host directories are mounted. Results bind input OIDs, tree OID, policy hash and image identity. Landing re-derives those preconditions and uses a Git transaction to verify both input refs and compare-and-swap staging. Local SQLite receives the receipt and events. An event write after the ref transaction is not atomic across Git and SQLite; crash reconciliation remains required.

The local API projects that ledger and owns bounded asynchronous verification jobs. The Next.js export is static, independently hostable and has no backend upload service. Hosted marketing pages cannot access local code. The local dashboard needs the launch token to read project state or start verification. Agent adapters and optional remote MCP text are untrusted evidence sources; neither controls authorization.

SQLite WAL is single-host storage, not distributed consensus. Claims are advisory and fenced by epochs, not OS file locks. Graph facts have immutable snapshot provenance; full temporal-decision invalidation and multi-machine coordination are future work.

# Roadmap

Current acceptance map: RELEASE_AUDIT.md. The feature stack includes explicit
context, board publication/read-only reconciliation and benchmark v2. Those
branches remain unmerged while current CI is blocked by account billing and
independent review is unavailable. Benchmark v2 measures designed fixtures only;
real-agent effectiveness and authenticated provider behavior remain unverified.

The offline Git/TypeScript/container/staging slice has working local evidence. Current release work is failure/crash reconciliation, complete schemas, temporal lineage and coordination rules, provider process tests, approved MCP verification, task-bound optional history enrichment, and platform packaging.

Before declaring a release candidate, execute every Section 20 check from a clean checkout, publish authorized CI evidence, review platform dependencies/licenses, and resolve remaining high-risk security gaps. A polished dashboard does not waive those gates.

After verified user trials: authenticated cross-machine coordination, PostgreSQL, cross-repository contracts, more languages, decision invalidation benchmarks, and optional protected PR integration. No schedule or production-readiness claim is implied.

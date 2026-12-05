# Roadmap

Immediate security release: verify and integrate the cross-spawn7.1.2 / targeted
minimatch11.0.10 patch, then publish separately versioned v0.1.0-beta.2 through the
existing full release gates. Confirm new assets/provenance and native execution
before promoting the existing Site's download links. Beta.1 remains immutable
with a public advisory note; its functional proofs are historical.

Current acceptance map: RELEASE_AUDIT.md. v0.1.0-beta.1 is published from dd0e5cd
after the full protected integration and release workflow. The feature stack
includes explicit context, board publication/read-only reconciliation and benchmark
v2. Current public CI passes; the older private-run billing refusals remain in
historical evidence. No billing limits were increased and no independent review
approval is claimed. Benchmark v2 measures designed fixtures only; real-agent
effectiveness and authenticated provider behavior remain unverified.

The offline Git/TypeScript/container/staging slice, failure/crash reconciliation,
schemas, temporal lineage, coordination rules, provider process fixtures, approved
MCP verification, optional task context and packaging have local/CI evidence.
The updated Site and anonymous hosted QA now pass. Next engineering work is
supported managed-host response-header hardening, authenticated provider trials,
native execution of additional published architectures, user feedback and separately
reviewed dependency updates. TypeScript major upgrades require analyzer parity.

Before declaring a release candidate, execute every Section 20 check from a clean checkout, publish authorized CI evidence, review platform dependencies/licenses, and resolve remaining high-risk security gaps. A polished dashboard does not waive those gates.

After verified user trials: authenticated cross-machine coordination, PostgreSQL, cross-repository contracts, more languages, decision invalidation benchmarks, and optional protected PR integration. No schedule or production-readiness claim is implied.

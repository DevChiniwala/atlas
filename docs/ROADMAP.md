# Roadmap

Next release candidate: beta.3 fixes reproduced Codex inherited-pipe hangs and
incorrect linked CLI version reporting, and pins Go1.27.5 after its security
release. Finish pinned-compiler/current-head CI, protected integration, a new
immutable release with actual eight-asset/native-five proof, then update the
existing Site and repeat hosted QA. It is not published yet. Exact scope and
remaining gates: [runtime update](RUNTIME_UPDATE_2026-12-10.md).

Security replacement completed: v0.1.0-beta.2 is published from 89dda699 with the
cross-spawn7.1.2 / targeted minimatch11.0.10 patch. Eight actual assets/provenance,
the 238-component SBOM, all five native targets and actual public Site version 5 QA pass.
Beta.1 remains immutable with its public advisory note and historical proofs.

Current acceptance map: RELEASE_AUDIT.md. v0.1.0-beta.2 is published from 89dda699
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
separately authorized authenticated provider trials, real OpenCrawl endpoint
validation, user feedback, additional adversarial fixtures and separately
reviewed dependency updates. TypeScript major upgrades require analyzer parity.

Before declaring a release candidate, execute every Section 20 check from a clean checkout, publish authorized CI evidence, review platform dependencies/licenses, and resolve remaining high-risk security gaps. A polished dashboard does not waive those gates.

After verified user trials: authenticated cross-machine coordination, PostgreSQL, cross-repository contracts, more languages, decision invalidation benchmarks, and optional protected PR integration. No schedule or production-readiness claim is implied.

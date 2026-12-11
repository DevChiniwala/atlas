# Roadmap

Published beta.3 from 83f4d80 fixes reproduced Codex inherited-pipe hangs and
incorrect linked version reporting, with Go 1.27.5/Node 22.24.0 security pins.
Protected integration, clean-source build, all eight actual assets/attestations,
structural 238-component SBOM validation (format annotations not asserted), all
five actual native archives and Site version 6 hosted byte/header/browser QA are complete.
[Acceptance map](RELEASE_AUDIT.md), [runtime update](RUNTIME_UPDATE_2026-12-10.md).

Beta.1/beta.2 and their dated proof remain intact. Beta.1's public advisory is
not cleared by historical functional/provenance tests. Current native PR
compatibility pins verified beta.3; this promotion needs its own checked normal
integration, not another release tag. No billing changes or independent review
approval are claimed. Benchmarks measure 24 designed synthetic fixtures; real-agent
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

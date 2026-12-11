# Roadmap

Published beta.4 from 619f3e4 packages the reviewed init/task/privacy/React fixes,
retaining Go 1.27.5/Node 22.24.0 security pins and TypeScript 6.0.3. All eight
actual assets/provenance, actual 238-component structural SBOM (format assertions
off), five native packages and Site 7 hosted checks pass.
[Acceptance map](RELEASE_AUDIT.md), [current status](IMPLEMENTATION_STATUS.md).

Finish this native PR-pin/docs promotion through its own checked normal PR.
No new runtime tag or Site deployment is needed. Prior releases remain immutable;
beta.1's advisory stays disclosed. Hold incompatible Node26 typings/TS7 proposals.

Next: reproducible beta-user reports, additional adversarial fixtures and
separately approved authenticated provider trials / real OpenCrawl endpoint.
Current mocks are not live interoperability; no paid call or history/board upload
is enabled by publication. Benchmarks measure 24 synthetic fixtures, not actual
agent effectiveness. Containers and local hooks are not hostile multi-tenant isolation.

After verified user trials: authenticated cross-machine coordination, PostgreSQL,
cross-repository contracts, additional languages, decision invalidation benchmarks
and optional protected PR integration. No schedule or production-ready claim.

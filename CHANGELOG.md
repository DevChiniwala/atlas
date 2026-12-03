# Changelog

## Unreleased

Deprecated the legacy JavaScript `postRisk`, `postVerification` and `enrichTask`
callbacks: they now return local refusals without network access or caller
payloads. Use the explicit `atlas context` and `atlas board` consent workflows.
The supported Go CLI/REST/MCP contracts and explicit search client are unchanged.

Initial original ATLAS implementation: isolated Git candidates, TypeScript contract analysis, SQLite ledger, approved Docker verification, receipt-bound staging CAS, advisory coordination, agent metadata adapters, read-only MCP/OpenCrawl integrations, local dashboard and labeled website demo. Includes deterministic fixture benchmarks and local execution evidence. Not a release candidate; see implementation status for incomplete functionality.

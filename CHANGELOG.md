# Changelog

All notable changes to ATLAS are documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- Hosted integrity proofs with bounded local reads, path/hash/count validation
- Refused unexpected redirects and stale-success invalidation
- Current manifest separated from retained historical manifests
- Concise handoff/status/audit files with exact prior-document archives

## [0.1.0-beta.2] — 2026-12-05

### Added
- Published five native targets (Linux AMD64/ARM64, macOS Intel/ARM64, Windows AMD64) with verified downloads and provenance
- 238-component CycloneDX SBOM schema validated
- Site version 5 with 97 asset hashes, security headers, CSP enforcement, 12 routes/themes/mobile, and dashboard isolation

### Fixed
- Pinned `cross-spawn` to 7.1.2 for GHSA-w3gc-668g-rf8f (Windows batch-path correction)
- Patched `minimatch` 11.x to 11.0.10 for GHSA-3924-r96c-gp9w

### Security
- Public site now serves static export with five security headers, per-document script-hash CSP, and no-transform payload integrity
- Zero normal CSP violations or dashboard API requests in live checks

## [0.1.0-beta.1] — 2026-12-04

### Added
- Initial ATLAS implementation: isolated Git candidates, TypeScript contract analysis, SQLite ledger with WAL mode
- Approved Docker verification with read-only rootfs, tar transport, tmpfs, and network isolation
- Receipt-bound staging CAS with content-addressed facts
- Advisory coordination system (tasks, intents, claims/leases)
- Agent metadata adapters for Claude and Codex
- Read-only MCP server (stdio transport) with status/preflight/verify tools
- OpenCrawl integration (search client only, no telemetry)
- Local Next.js dashboard and labeled website demo
- Deterministic fixture benchmarks (24 fixtures) with local execution evidence
- Five runtime archives with checksums, manifest, and CycloneDX SBOM published with GitHub build provenance
- Three-platform CI (Linux/macOS/Windows) with security scanning (govulncheck, pnpm audit, gitleaks)

### Changed
- Intent publication now refuses unavailable/corrupt claim storage with exit code 4
- Portable snapshot/import validation covers additional reserved device aliases
- Snapshot names must be valid UTF-8 without control characters
- Validation patterns compiled once at startup

### Deprecated
- Legacy JavaScript `postRisk`, `postVerification`, and `enrichTask` callbacks now return local refusals without network access. Use `atlas context` and `atlas board` consent workflows instead.

### Security
- All eight published assets downloaded anonymously and attestations verified against exact repository, workflow, tag, and source digest
- Not a production security certification; see `docs/IMPLEMENTATION_STATUS.md` for incomplete functionality

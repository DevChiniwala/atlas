# Contributing

Use separate worktrees for concurrent agents and avoid shared file ownership. Read AGENTS.md and ATLAS_MASTER_BUILD_PROMPT.md. Install pinned dependencies; build the binary in `bin/`. Run `go test ./...`, `go vet ./...`, `pnpm test`, and `pnpm --filter @atlas/web build`. `node scripts/check.mjs` captures exact outputs. The container demo is optional locally but required for verification-engine changes before release.

Test both success and denial behavior in generated repositories. Never run destructive fixtures on a contributor checkout. Do not add provider calls, telemetry, uploads, pushes or global configuration changes as implicit side effects. Preserve third-party notices; regenerate the installed dependency inventory after dependency updates. Record limitations and evidence in docs/IMPLEMENTATION_STATUS.md. Do not label untested code complete.

Use the repository's bug form for reproducible failures and feature form for
requests. Include the release/commit, relevant tool versions, minimal steps,
expected/actual behavior and sanitized report or receipt identifiers. Issues are
public: omit credentials, provider transcripts and private source. Suspected
vulnerabilities use [private reporting](SECURITY.md). In PRs, list exact commands,
results and skips; mock or static results do not establish container execution.

# Contributing

Use separate worktrees for concurrent agents and avoid shared file ownership. Read AGENTS.md and ATLAS_MASTER_BUILD_PROMPT.md. Install pinned dependencies; build the binary in `bin/`. Run `go test ./...`, `go vet ./...`, `pnpm test`, and `pnpm --filter @atlas/web build`. `node scripts/check.mjs` captures exact outputs. The container demo is optional locally but required for verification-engine changes before release.

Test both success and denial behavior in generated repositories. Never run destructive fixtures on a contributor checkout. Do not add provider calls, telemetry, uploads, pushes or global configuration changes as implicit side effects. Preserve third-party notices; regenerate the installed dependency inventory after dependency updates. Record limitations and evidence in docs/IMPLEMENTATION_STATUS.md. Do not label untested code complete.

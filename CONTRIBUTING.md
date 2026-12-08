# Contributing to ATLAS

Thanks for your interest in contributing to ATLAS. This guide covers everything you need to get started.

## Prerequisites

| Tool | Version | Required |
|------|---------|----------|
| Go | 1.27+ | Yes |
| Node.js | 22+ | Yes |
| pnpm | 10+ | Yes |
| Docker | 27+ | Only for container verification |
| Git | 2.40+ | Yes |

## Development Setup

```bash
# Clone the repository
git clone https://github.com/DevChiniwala/atlas.git
cd atlas

# Install Node dependencies
pnpm install

# Build the Go binary
go build -o bin/atlas ./cmd/atlas

# Verify the build
./bin/atlas version
./bin/atlas doctor
```

If Go is not on your PATH, set `ATLAS_GO` to the full path of the `go` binary.

## Running Tests

```bash
# Go unit tests
go test -count=1 ./...

# Go vet
go vet ./...

# Node/TypeScript tests
pnpm test

# Web dashboard build
pnpm --filter @atlas/web build

# Full check script (captures exact outputs)
node scripts/check.mjs
```

The container demo (`make demo`) is optional locally but **required** before submitting changes to the verification engine.

## Project Structure

```
cmd/atlas/          Go CLI entry point and subcommands
internal/           Go packages (ledger, graph, verification, api, coordination)
analyzers/          TypeScript semantic analyzer
adapters/mcp/       MCP server (stdio transport)
web/                Next.js dashboard
scripts/            Build, test, and release scripts
benchmarks/         Performance benchmark harness
docs/               Architecture docs, evidence, and status
```

See `docs/ARCHITECTURE.md` for detailed component descriptions.

## Branching Strategy

| Prefix | Purpose |
|--------|---------|
| `claude/*` | Changes authored with Claude |
| `codex/*` | Changes authored with Codex |
| `feature/*` | Manual feature branches |

All branches merge into `master` via pull request. Keep branches focused — one concern per PR.

## Making Changes

1. **Create a branch** from `master`:
   ```bash
   git checkout -b feature/your-change master
   ```

2. **Make your changes.** Follow the code style section below.

3. **Test thoroughly.** Run the full test suite. Test both success and denial/error paths.

4. **Commit** with a clear message describing the *why*, not just the *what*.

5. **Open a pull request** using the PR template. Fill in every section.

## Code Style

**Go:**
- Format with `gofmt` (enforced by CI)
- Pass `go vet ./...` with no warnings
- Errors must be checked — never discard an `error` return
- Wrap errors with context: `fmt.Errorf("land: %w", err)`

**TypeScript / JavaScript:**
- Strict mode (`"strict": true` in tsconfig)
- Use ES modules (`.mjs` for scripts, `.ts`/`.tsx` for web)
- Prettier for formatting

**General:**
- No comments explaining *what* — use clear names instead
- Comments only for non-obvious *why*: hidden constraints, workarounds, surprising behavior
- Keep functions focused; prefer small files over monoliths

## Testing Guidelines

- **Pin behavior, not implementation.** Tests should fail when behavior changes, not when internals are refactored.
- **No tautology tests.** A test that can never fail is worse than no test.
- **Follow existing patterns.** See `reclaimStaleDaemons` for the injectable-seams approach used in coordination tests.
- **Test denial paths.** Verify that invalid input, missing permissions, and error conditions produce correct behavior.
- **Never run destructive fixtures** on a contributor checkout.

## What NOT to Do

- Do not add provider API calls, telemetry, uploads, pushes, or global configuration changes as implicit side effects
- Do not label untested code as complete
- Do not commit secrets, credentials, or `.env` files
- Do not modify `AGENTS.md` or `ATLAS_MASTER_BUILD_PROMPT.md` without discussion

## Dependencies

- Preserve third-party notices in `THIRD_PARTY_NOTICES`
- After adding or updating dependencies, regenerate the license inventory:
  ```bash
  node scripts/licenses.mjs
  ```

## Documentation

- Record limitations and evidence in `docs/IMPLEMENTATION_STATUS.md`
- Update the CHANGELOG when adding user-facing changes
- If your change affects the CLI, API, or MCP interface, update the relevant docs

## Review Process

All PRs require review before merge. Reviewers check for:
- Tests that pin the new behavior
- No regressions in existing tests
- Clean `go vet` and `pnpm test`
- Web dashboard builds successfully
- No secrets or sensitive data in the diff

## Getting Help

- Browse existing [issues](https://github.com/DevChiniwala/atlas/issues) and [pull requests](https://github.com/DevChiniwala/atlas/pulls)
- Read the [architecture docs](docs/ARCHITECTURE.md) for design context
- Check `atlas doctor` output for environment diagnostics

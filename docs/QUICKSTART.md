# ATLAS Quickstart

Get ATLAS running locally in under 5 minutes. This guide walks you through building, running the demo, and trying it on your own repository.

## Prerequisites

- **Go 1.27+** — [install](https://go.dev/dl/)
- **Node.js 22+** with **pnpm 10+** — [install Node](https://nodejs.org/), then `corepack enable`
- **Git 2.40+**
- **Docker 27+** — only needed for container verification (optional for preflight)

## 1. Clone and Build

```bash
git clone https://github.com/DevChiniwala/atlas.git
cd atlas
pnpm install
go build -o bin/atlas ./cmd/atlas
```

Verify the build:

```bash
./bin/atlas version
# atlas 0.1.0-dev

./bin/atlas doctor
# JSON output showing available tools
```

## 2. Run the Demo

The built-in demo creates a temporary Git repository with two branches that have conflicting TypeScript changes, then runs ATLAS preflight analysis on them:

```bash
./bin/atlas demo
# or
make demo
```

You'll see ATLAS detect semantic conflicts between the branches — the kind that Git's textual merge misses.

## 3. Try It on Your Repository

Navigate to any Git repository with two branches containing TypeScript files:

```bash
./bin/atlas --repo /path/to/your/repo preflight branch-a branch-b
```

ATLAS outputs a JSON report with:
- `classification` — `NO_DETECTED_CONFLICT`, `CONTRACT_BREAK`, `TEXTUAL_CONFLICT`, or `UNKNOWN`
- `gate` — whether the branches can safely merge
- `evidence` — detailed analysis of which symbols conflict and why

Exit codes: `0` = clean, `1` = conflict detected, `3` = unknown/incomplete analysis.

## 4. Initialize ATLAS in a Repository

```bash
cd your-repo
atlas init
```

This creates `.atlas/config.json` and the SQLite ledger. The ledger stores verification receipts, the temporal change graph, and coordination state.

## 5. Set Up Container Verification (Optional)

Container verification runs your project's checks inside an isolated Docker container with read-only rootfs and no network access.

1. Build or pull a verifier image with your project's toolchain
2. Configure `.atlas/config.json`:

```json
{
  "version": 1,
  "image": "sha256:<your-image-id>",
  "checks": [
    {
      "name": "typecheck",
      "argv": ["npx", "tsc", "--noEmit"],
      "timeout_seconds": 120
    }
  ]
}
```

3. Review the policy and approve:

```bash
atlas config validate
atlas config approve --accept-execution
```

4. Run full verification:

```bash
atlas verify branch-a branch-b
```

## 6. View the Dashboard

Build and serve the web dashboard:

```bash
pnpm --filter @atlas/web build
atlas open
```

This starts a local API server at `127.0.0.1:7431` and opens the dashboard showing your repository's temporal change graph, verification receipts, and coordination state.

## What's Next

- Read the [Architecture docs](ARCHITECTURE.md) for how ATLAS works under the hood
- See the [Protocol spec](PROTOCOL.md) for the full JSON schema
- Check [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) for current limitations
- Try the [MCP server](../adapters/mcp/) for integration with AI coding agents

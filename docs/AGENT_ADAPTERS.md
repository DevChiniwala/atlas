# Agent adapters

The local MCP server exposes status, preflight, policy-gated verification,
doctor, graph, branch inspection, receipt lookup, and advisory task creation
and updates. Graph and inspection can initialize or migrate the local ledger.
CLI
reports must be JSON objects; malformed output and unexpected child failures
return a fixed `isError` result without raw stdout/stderr. Expected conflict and
NOT_VERIFIED reports remain structured results. Early branch validation rejects
dot/empty components; Git still resolves authoritative refs. Run
`node scripts/mcp-smoke.mjs` after building bin/atlas to check actual stdio/CLI
behavior offline. This creates its own temporary repository and calls no provider.

The core does not require Claude or Codex. `atlas agents list` reports declared capabilities; `doctor` checks executable availability without probing provider authentication or making model calls.

Claude supports SessionStart, PreToolUse, PostToolUse, PostToolUseFailure and Stop metadata ingestion according to the official hook documentation linked in research/upstreams.md. `atlas agents install claude` prints a dry-run settings merge. Add `--apply` to write only repo-local `.claude/settings.local.json`. `atlas agents uninstall claude --apply` removes only ATLAS-owned handlers. Existing unrelated permissions and hooks are preserved. No global settings are changed. Hooks observe; this adapter does not claim pre-write blocking or an unbypassable security boundary.

Codex integration uses the public `codex exec --json` subprocess. `atlas agents run codex "prompt"` explicitly invokes the configured client with workspace-write sandbox and streams JSONL metadata into the ledger. This command can consume the user's configured provider credits; it is never called by preflight, status or verification. No equivalent pre-write interception is claimed. `atlas agent-event codex SESSION` can ingest one JSON event from stdin for testing/bridging. There is no persistent Codex installation to remove.

Only normalized metadata is retained: phase, tool name or item type. Raw transcripts, prompts, tool output and credentials are not stored. Events are capped at 1 MiB and use stable deduplication keys. Unknown provider formats are refused rather than interpreted as authorization. Capability flags and parser fixtures are tested; actual authenticated model runs have not been performed in this build.

Fake subprocess tests cover normal completion, incomplete streams, malformed JSON, nonzero exit, event deduplication and non-retention of provider text. Settings writes use a local exclusive lock and a fully written temporary file; an abandoned lock is deliberately refused until inspected.

Controlled Codex execution also bounds inherited output descriptors. Cancellation,
parent exit with a descendant holding stdout/stderr, and malformed input cannot
leave ATLAS waiting indefinitely for those descriptors. The adapter uses Go-owned
copy pipes with a one-second WaitDelay; incomplete output or forced pipe closure
is a failed run, even if a turn.completed event was observed. Regression fixtures
run only local test executables and check the failed session projection without
retaining their private payloads.

This bounds ATLAS's stream handling and reaps its controlled subprocess. It does
not establish termination of every detached descendant, cancellation of a remote
provider request, or a refund of provider quota. Provider execution remains an
explicit operation with the configured client's permissions and sandbox.

Both adapters report supportsTaskIntent=false: the separate manual intent CLI is not a provider-native capability. Neither adapter claims pre-write blocking.

Normalized events and session projection commit atomically. Session worktree,
branch and observed commit come from Git, not provider payloads. Set the local
`ATLAS_TASK_ID` environment variable to an existing task to associate a session;
unknown task IDs are refused. Replayed events do not duplicate sessions. Claude
Stop and Codex turn.completed are turn boundaries and do not close a session.
A controlled Codex subprocess ending closes its observed session as completed or
failed. Other recorded active sessions mean last-observed activity, not a
heartbeat-backed connectivity claim. Dependency facts cover only analyzed,
committed heads, not unsaved/uncommitted edits or arbitrary provider intentions.

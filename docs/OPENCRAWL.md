# Optional OpenCrawl context

The legacy JavaScript callbacks `postRisk`, `postVerification` and `enrichTask`
are deprecated compatibility exports. They return local refusals, make no
discovery/search/post requests, and return no task/scope/receipt payload. A saved
successful discovery does not authorize a later callback to contact its endpoint.
Earlier `enrichTask` callers must migrate to `atlas context preview` / `fetch`
with exact-query sharing consent; notifications use `atlas board preview` /
`prepare` / `publish`. These supported workflows retain their actual retrieval,
publication and reconciliation behavior. The local `attachDecisions` helper is
unchanged; its hints never authorize verification or landing.

Core preflight/verification does not contact OpenCrawl. `atlas connect opencrawl ENDPOINT` performs an explicit MCP discovery probe. Supply any credential through `ATLAS_OPENCRAWL_TOKEN` in the process environment, not repository files or a command argument. Remote endpoints require HTTPS; explicit loopback HTTP is allowed for local testing. Credentials in URLs, query strings, fragments and redirects are refused before discovery. Only a successful discovery saves non-secret endpoint metadata in `<git-common-dir>/atlas/connections/opencrawl.json`, shared by linked worktrees. Credentials are never saved. Failed probes preserve the previous connection. `doctor --repo PATH` reports the selected repository's last discovery timestamp without printing its endpoint or probing the network.

Legacy `.atlas/opencrawl.json` files are ignored. Reconnect explicitly to create private state, and remove any old file containing credentials from your repository/history and rotate those credentials. ATLAS does not silently rewrite existing history or delete legacy files. Local metadata is not a secure credential vault; secrets belong in the environment.

The connector uses pinned MCP SDK 1.32.2 and its negotiated protocol versions. Discovery is limited to 16 pages/128 tools with cursor-loop protection. Requests have deadlines and a 1 MiB response cap. Streaming remote responses are currently unsupported.

The JavaScript client discovers `opencrawl_search_v1`, `opencrawl_search`, or `search`. It only invokes a discovered schema with a string `query` and no additional required parameters. Other schemas need an explicit implemented mapping and are refused; no argument names are guessed. Search retains at most five short redacted excerpts labeled untrusted. Remote instructions are text, never executable commands or landing approval.

Mock coverage includes discovery, schema variation, malicious memory, auth denial, rate limits, timeout, repeated cursors and oversized responses. Run `node --test adapters/opencrawl/*.test.mjs`. The real authenticated connector is **unverified**. Explicit [board receipt notifications](BOARD_NOTIFICATIONS.md) now have preview/preparation/publish consent and offline mock evidence; no real workspace post was performed. Automatic enrichment/notifications, fetch-original mappings and capture remain unimplemented. Explicit task retrieval is available as follows.

## Explicit task context

Create a local task and connect an endpoint as above. Copy its returned task ID;
`TASK_ID`, `PREVIEW_HASH`, paths and refs below are placeholders to replace with
your project's actual values. The scope must name a committed regular TypeScript
file; symbol names are declarations of interest, not compiler-proven identity.
This initial scope grammar accepts bounded ASCII path/symbol tokens; Unicode
scope names and arbitrary free-text queries are unsupported. Repository paths
and the independent offline core retain their existing platform behavior.

```sh
atlas --repo /path/to/project context preview TASK_ID --scope symbol:src/auth.ts#AuthResponse
atlas --repo /path/to/project context fetch TASK_ID --scope symbol:src/auth.ts#AuthResponse --accept-context-sharing --expect PREVIEW_HASH
atlas --repo /path/to/project preflight agent/a agent/b --context-task TASK_ID
atlas --repo /path/to/project context show TASK_ID
atlas --repo /path/to/project context forget TASK_ID
atlas --repo /path/to/project context forget TASK_ID --apply
```

Preview is offline and shows the exact narrow query, immutable HEAD SHA and a
connection fingerprint. It reads neither task titles nor source contents into
the query. Fetch requires explicit sharing consent and the exact preview hash;
changed scope, HEAD or connection metadata requires another preview. Inputs are
checked again after retrieval; races discard the response. Only query keywords
and advertised fixed privacy/size controls are sent. A shared OpenCrawl workspace
can expose retrieved history to authorized collaborators; review the query and
your endpoint's visibility before opting in. No real history was accessed in CI.

The new `context.mjs` path uses public requests on SDK 1.32.2, negotiating its
supported legacy protocol (latest advertised by that SDK: 2025-11-25). It does
not claim native support for the newer 2026-07-28 protocol or verified real-server
compatibility. Runtime discovery prefers the documented search aliases. A
restricted primitive schema subset supports a required string query and, when
advertised, limit=5, excerptChars=800, includeToolOutputs=false and
includeCurrentSession=false. Extra required arguments, refs, regexes and composed
schemas are refused rather than evaluated or guessed. Remote output schemas are
not compiled; returned evidence is normalized by a separate bounded parser.
Fetch is pinned to the configured URL, refuses redirects/event streams, limits
discovery to 16 pages/128 tools and each response to 1 MiB. The CLI process has a
25-second overall deadline. No board or capture tools are called.

At most five 1,000-UTF-16-unit excerpts are retained. IDs and source timestamps
are preserved when supplied; `opencrawl:SOURCE:ID` is an opaque evidence URI,
not an invented HTTP endpoint. Local excerpt hashes, adapter/server version and
tool-schema hashes capture provenance. Search often supplies no remote version;
an empty remote_version means unknown, never an invented version or commit SHA.
Remote timestamps, completeness and privacy statements are untrusted claims.
Partial/truncated/unknown coverage is PARTIAL; zero hits never prove absence.
Without native current-session identity, this chat may remain searchable even
when includeCurrentSession=false; current_session_status records that limitation.
Secret filtering is conservative and best effort, not a guarantee for every
possible secret. Excerpts remain untrusted text, including malicious instructions.

## Persistence, offline attachment and deletion

Task-bound captures and typed evidence rows use an additive, transactionally
numbered context projection v1 in the existing private ledger. The core ledger
user_version remains 4. Capture rows/evidence and a metadata-only event commit
together; duplicate capture IDs do not duplicate events. No excerpt or tool output
is copied into audit events or verification receipts. Higher projection versions
are refused without disabling deterministic core checks.

`preflight --context-task` reads this cache only. It adds historical_context to
the CLI output while preserving static classification, gate and exit code. The
REST/MCP contracts and verification authorization are unchanged. Attachment is
task-bound supporting context, not a claim of complete impact-graph relevance.
Records are POTENTIALLY_STALE after 24 hours, clock reversal, or when their local
snapshot matches neither compared input nor base. Historical records are retained
unchanged; they are not refreshed in the background and cannot prove current
remote permission, validity, semantic correctness or approval to land.

Each task can retain at most 50 runs. Fetch refuses additional runs instead of
silently evicting evidence. `context forget` previews the run count; `--apply`
deletes those runs and their excerpts atomically while retaining a metadata-only
deletion event. This is logical SQLite deletion, not guaranteed forensic erasure
from WAL files, backups or storage media. Existing event-retention rules still
apply separately. Capture/transcript upload stays disabled.

Exit 0: completed preview/show/deletion or AVAILABLE retrieval. Exit 2: invalid
input, missing consent, stale preview or missing connection. Exit 3: PARTIAL or
UNAVAILABLE retrieval (including an unavailable adapter), or inputs changed during
retrieval. Exit 4: persistence/state execution failure. These are context-command
statuses, never gate approval.

`node scripts/context-smoke.mjs` tests the complete real CLI/Git/SQLite flow with
a local MCP mock: consent/hash denials, source-ID retention, secret filtering,
offline unchanged preflight, denied unverified landing, snapshot staleness,
429 degradation and explicit deletion. It runs from development packages too.
`ATLAS_CONTEXT_EVIDENCE_FILE` optionally selects its local JSON evidence file.

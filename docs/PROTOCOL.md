# Protocol version 1

`intent publish` returns exit 4 when claim storage cannot be queried/scanned;
no intent or successful publication ID is created. Ordinary no-claim publication
retains exit 0, invalid operations retain exit 2, and existing lease-holder rules
are unchanged. Success JSON and state schema versions are unchanged.

## Board notifications

`board reconcile ID [--message-id NUMBER]` is an offline read preview. Execution
requires `--expect READ_PREVIEW_HASH --accept-read` and the same query/connection/
delivery state. Only board_list/board_read are callable. `board observations ID`
reads the last 20 metadata observations offline. Schema:
pkg/protocol/board-reconciliation.schema.json. MATCH_OBSERVED returns 0;
NO_MATCH_OBSERVED/AMBIGUOUS/UNAVAILABLE return 3, invalid consent/state 2 and local
persistence failure 4. These statuses are untrusted observations and cannot
promote dispatch, verify code, authorize retry or affect any landing condition.

`board preview|prepare --receipt ID --workspace NAME --channel NAME --agent HANDLE`
previews immutable receipt metadata or explicitly discovers/prepares it.
`board publish ID --expect APPROVAL_HASH --accept-workspace-visibility` is the
separate external-write boundary. `board status ID` is local; `board forget ID
[--apply]` handles explicit local retention. Schema: pkg/protocol/board.schema.json.
Visibility is a local workspace-wide consent declaration, not a fabricated provider
ACL parameter. PREPARED -> DISPATCHING is a SQLite CAS plus event; subsequent
ACKNOWLEDGED/NOT_SENT/OUTCOME_UNKNOWN states never grant verification/landing.
Component schema v1 is additive; core ledger v4 and REST/MCP APIs are unchanged.
See BOARD_NOTIFICATIONS.md for exits, expiry, payloads and ambiguous-outcome limits.

## Task context

`context preview|fetch TASK --scope file:PATH|symbol:PATH#NAME` is a new opt-in
CLI workflow. Fetch additionally requires --accept-context-sharing and --expect
with the exact preview_hash. `context show TASK` and `context forget TASK [--apply]`
operate locally. Schemas: pkg/protocol/context.schema.json. The context projection
has its own numbered version 1; the existing ledger schema and REST/MCP APIs are
unchanged. `preflight A B --context-task TASK` adds cached historical_context only,
never changes static/gate verdicts and makes no network calls. Context status
AVAILABLE/PARTIAL/UNAVAILABLE is separate from verification PASS/FAIL/NOT_VERIFIED.
See OPENCRAWL.md for privacy, provenance, staleness, deletion and exit details.

## Explicit dependency import

`atlas --repo PATH deps import PLAN.json` returns a deterministic no-write preview.
`--apply --expect SHA256` requires that exact preview content hash and a fresh
destination. Success is exit 0; invalid input, stale preview or unsupported source
is exit 2; cancellation/output execution failure is exit 4. This command never
issues a verification verdict or stages/commits files. Plan/report schema:
pkg/protocol/dependency-import.schema.json;
runtime also enforces bounded regular UTF-8 files, portable paths and license retention.
The published snapshot/import.json records capture provenance. See DEPENDENCY_IMPORT.md
for selection, native tsconfig mapping, commit requirements and crash recovery.

Reports default to JSON. Use `--repo PATH` to choose a local repository.
`--json` and `--no-color` remain accepted. Branch inputs are local names or
full `refs/heads/` refs. Preflight and verification compare exactly two
distinct branches with one merge base.

Source builds also accept `--text` on `doctor`, `demo`, `config explain`, `preflight`, `verify` and
`receipt show`. Use a single format per command. Text output summarizes
the first four new diagnostics, three changes, two consumer references per
change and three analysis limitations. It escapes terminal control characters
and shortens individual fields. Check logs, command arguments and cached
history excerpts stay out of the summary. Use the default JSON report for
full evidence and automation. Usage errors still return JSON. The setup
report below also supports text output for invalid policy. The choice of renderer leaves the exit status and the stored receipt
unchanged. Retrieving a failed or incomplete receipt successfully exits 0.
Inspect its `verdict` before making any decision.

Exit 0 means a successful operation or no static conflict detected. Exit 1
indicates a conflict, failed check or refused landing. Exit 2 covers invalid
invocation or configuration. Exit 3 covers unknown analysis, incomplete setup
or missing verification. Exit 4 indicates execution or environment failure.
A preflight or setup exit of 0 cannot authorize staging.

### Example output

`atlas demo --text` and `pnpm demo --text` run the two real generated
projects. The compact report separates TypeScript diagnostic counts, Git
merge results, and verification status. With no verifier image, zero branch
diagnostics and a clean Git merge still produce two NOT_VERIFIED receipts.
With the fixture image, successful individual checks and the combined
FAIL and PASS come from separate receipts. Demo success means the example
behaved as expected. It cannot authorize changes in your project.

JSON remains the default. An explicit `ATLAS_EVIDENCE_FILE` still receives
the complete report in either display mode. Keep it private because full
reports include temporary paths and check arguments. Raw logs and absolute
paths are omitted from the compact view.

### Receipt reads

`atlas receipt show ID` opens an existing ledger read-only. Lookup never initializes
a new ledger or migrates an existing one. An absent ledger or ID returns exit 2.
Unreadable state, malformed content or mismatched receipt identity returns a
generic JSON error with exit 4, even in text mode. A valid stored FAIL or
NOT_VERIFIED receipt is readable with exit 0. Its verdict still blocks landing.

The CLI, local API, graph coverage, board planner and staging path require the stored ID to
match the requested row and the digest to match the typed receipt. A matching
digest establishes local consistency only. Landing also rechecks current Git
inputs, the target, policy and execution proof.

## Policy

`atlas init` creates `.atlas/config.json` and a private ledger under the Git common directory. The initial policy is deliberately unusable. A valid policy looks like:

```json
{"version":1,"image":"sha256:<64 lowercase hex characters from docker image inspect>","checks":[{"name":"typecheck","argv":["/usr/local/bin/node","/opt/atlas/node_modules/typescript/bin/tsc","--strict","--noEmit","--ignoreConfig","auth.ts","consumer.ts"],"timeout_seconds":30}]}
```

The digest placeholder must be replaced with a local image ID. Every check
is required. Choose 1–16 uniquely named checks, absolute executable paths and
timeouts of 1–600 seconds. Review the image and every argument in the file.

### Diagnose and approve a policy

`atlas config explain` and `atlas config explain --text` are read-only.
They never create or migrate a ledger, approve policy, pull an image, start a
container or run a check. A WAL reader may still need SQLite sidecar files.
A valid policy produces its digest, image ID, required check count, ordered
timeouts, approval, image availability and one next step. A missing ledger
means there is no approval. An unreadable one gives no approval decision.
Names, arguments, raw parser errors and engine responses are withheld.

The [JSON schema](../pkg/protocol/config-report.schema.json) describes a
setup report. Its `verification` is always `NOT_VERIFIED`, even on exit 0.

| Exit | Result |
| --- | --- |
| 0 | Valid, approved policy and exact image confirmed on the local Linux engine. |
| 2 | Missing, starter or invalid policy. Usage errors use the usual error envelope. |
| 3 | Valid policy with missing approval, unavailable engine or unconfirmed image. |
| 4 | Policy access denied, unreadable ledger or environment failure. |

Image inspection has a five-second budget including engine checks. Engine
and image failures never fall back to host execution. `unconfirmed` covers
a missing image, inspection failure or mismatched ID. A setup report cannot
predict a later engine failure. `doctor` also restricts its Docker version
query to a local Linux engine.

`atlas config validate` reports the parsed policy's `policy_hash` and
`approved` flag without probing Docker. Compare the fingerprint with the
policy you inspected. Replace `REVIEWED_HASH` with its full 64 lowercase
hex digits. Run the command below only after you accept the image and every
command, including arguments and timeouts.

```sh
atlas config approve --expect REVIEWED_HASH --accept-execution
```

A different fingerprint stops the command with exit 2 before a writable
ledger open. The older form without `--expect` still approves the current
parsed policy and requires explicit consent. The hash covers the parsed
policy, so whitespace changes alone leave it unchanged. Approval stays
bound to that hash. Reverting to a previously approved policy can restore
its approval. Repeating `init` preserves an existing file and reports the
current approval for a valid policy.

### Verification and staging

`atlas verify A B --target refs/heads/atlas/staging` creates a receipt. `atlas receipt show ID` displays it. `atlas land --receipt ID --target refs/heads/atlas/staging` is separate and explicit. It requires PASS, complete checks, the same current policy, unchanged input refs/tree and target old OID. Target refs must be under `refs/heads/atlas/`, nonsymbolic and not checked out. Existing staging must be an ancestor of both inputs before verification.

Reports carry schema version, repository/common directory, base/input commit OIDs, refs, candidate tree OID, classification, gate and compiler evidence. Receipt records additionally contain immutable image ID, policy hash, check argv/status/exit/log/duration, creation time and receipt hash. Hashes are not signatures.

Analyzer v3 adds `states.*.configuration` within compiler evidence: root config
entrypoint (or null for ATLAS defaults), loaded config SHA256 hashes/fingerprint,
selected root files, actual program files and unselected TS files. These are
deterministic snapshot-relative paths. Existing top-level API fields and verdict
semantics remain unchanged. See TYPESCRIPT_ANALYZER.md for supported scope.

Current execution additionally binds `execution_profile: atlas-linux-tmpfs-v1`
and `input_manifest_hash` (canonical SHA256 of tree/profile/sorted path/blob/mode/
size entries). Legacy receipts omit those fields and remain digest-readable;
landing requires current proof and re-derives the manifest. Only regular Git
100644/100755 files are supported. Symlinks, submodules and ambiguous paths are
refused. Missing runners/transport failures never become PASS.

## Local API

`atlas open` binds only `127.0.0.1:7431`. The random token is printed in a URL fragment, removed from the address bar and retained in browser session storage. Except GET `/api/v1/health`, API requests require `Authorization: Bearer TOKEN`. Host and Origin are checked; no cross-origin access is enabled.

`ATLAS_DASHBOARD_PORT` selects a different numeric loopback port; `0` selects an
unused port and prints its actual URL. The default remains 7431. Smoke tests use
ephemeral ports so an existing user preview is left running.

- GET `/api/v1/state` reads one SQLite snapshot. It includes up to 100 tasks, 100 claims, 100 events, 30 full receipts in newest-first order and 500 facts. It returns 500 before sending any partial state if a receipt in that window fails validation. Intact receipts remain accessible individually by ID.
- GET `/api/v1/tasks`: task list with id, title, status, created_at.
- GET `/api/v1/agents`: agent claims and sessions.
- GET `/api/v1/changesets`: changeset list with session/receipt/SHA references.
- GET `/api/v1/decisions`: decision list with contract/assessment/supersede state.
- GET `/api/v1/graph`: full temporal graph view (sessions, changesets, symbols, edges, decisions).
- GET `/api/v1/graph/affected?path=X&name=Y`: which active sessions depend on a contract.
- GET `/api/v1/graph/stale`: decisions referencing changed contract signatures.
- GET `/api/v1/graph/coverage?path=X&name=Y`: which receipts verified a symbol.
- POST `/api/v1/preflight`: JSON `{ "left":"a", "right":"b" }`.
- POST `/api/v1/verify`: same fields plus `"approved":true`; requires a separately approved policy. Returns a job ID, HTTP 202.
- GET `/api/v1/jobs/ID`: job state and eventual receipt.
- POST `/api/v1/jobs/ID/cancel`: requests cancellation. Only one verifier runs at a time; jobs are retained in bounded process memory.

API jobs are not durable across server restarts; receipts/events are durable. Authenticated API requests are limited to 120 per minute per server. Policy, report and receipt shapes are defined in pkg/protocol/contracts.schema.json and checked against real recorded receipts. Runtime checks additionally enforce approval, ref freshness, unique check names and executable paths; a schema-valid receipt alone never authorizes landing. The stdio MCP server exposes status, preflight, verification, doctor, graph, branch inspection, receipt lookup, and two advisory task operations. Graph and inspection can initialize or migrate the local ledger. Verification requires a pre-approved container policy and has a 10-minute timeout. Arguments are validated before dispatch.

### Review and recovery in the dashboard

Only a loopback session can submit a verification. Branch inspection carries
both branch names and their resolved commits into a review. A manual pair
can also be entered. The client refreshes state before a submission, clears
one-run consent on selection or policy changes and blocks detected drift.
It sends the existing v1 branch names and explicit approval. The server
reserves its single job slot and resolves both commits with a bounded lookup
before returning HTTP 202. The worker compares both prepared heads and the
parsed policy digest with the values captured on admission. Unavailable
inputs or a mismatch produce a failed job with a fixed recovery message
and no receipt. Cancellation retains its separate state. These outcomes
do not start checks. A second submission while busy gets HTTP 429.

A branch or policy can still change between the browser's last refresh
and the initial server read. Compare the returned commits and policy hash
with the reviewed values before using a receipt. A PASS applies only to
the candidate identified in that receipt. Landing independently rechecks
the refs, target and policy.

The browser keeps the running job ID in session storage by repository.
A reload resumes polling without submitting anything. A missing job after
restart stops polling. Check durable receipts before trying again.
Background state and graph reads pause while the document is hidden.
Pending jobs keep polling and handle rate limits independently. The hosted
fixture has no access to local tokens, calls or receipt data.

Graph filters and page controls apply to the client view. A link to another
page can still open its contract. The dependency table and inspector provide
full labels, direction and confidence. Coverage is historical evidence.
The selected receipt and current target still require independent validation
by the CLI before landing.

## Temporal graph CLI

- `atlas graph`: full graph view (sessions, changesets, symbols, edges, decisions).
- `atlas graph affected PATH NAME`: which active sessions have changesets depending on the named contract. Exit 1 if any are affected.
- `atlas graph stale`: decisions whose referenced contract signature no longer matches the latest. Exit 1 if any are stale.
- `atlas graph coverage PATH NAME`: which receipts verified edges involving the named symbol.
- `atlas inspect --branch NAME` selects the exact local branch. `fix` and `refs/heads/fix` are equivalent. `team/fix` is a separate branch.

### Local retention

**Source only.** The published beta.4 implementation deletes records immediately
and can ignore a dry-run flag. Avoid that command on beta.4. Confirm the updated
help includes "preview by default" before using these instructions.

From the repository you intend to maintain, run `atlas prune --older-than 30`.
The same preview is available with `--dry-run`. Review `eligible.events` and
`eligible.unreferenced_facts`. In preview, `applied` is false and the two
`pruned` counters are zero. A missing ledger stays absent. Preview and
deletion require an up-to-date ledger, and neither migrates an older schema.

- Only `atlas prune --older-than 30 --apply` authorizes deletion for that
  invocation. The positive day count defaults to 30. The cutoff is recalculated
  at execution, in UTC at whole-second precision. Preview counts can change.
- The cutoff applies to events. Unreferenced facts have no timestamp, so all
  orphan facts qualify. Receipt input, base and candidate snapshots are retained.
- The pending, completed and reconciled landing journal survives, along with
  verification completions, recovery requests and results, and prior pruning
  summaries. A nonempty deletion writes one `retention.pruned` event with its
  cutoff and counts in the same transaction. An audit failure rolls it back.
- A duplicate or missing option, invalid day count, unknown argument or
  conflicting `--dry-run --apply` exits 2 before deletion. Retention never
  updates Git refs. Ledger removal does not promise physical erasure of backups.

This change also opens existing local history read-only during preflight.
An unavailable history projection never authorizes a merge. SQLite can maintain
its own WAL sidecars when reading an existing database.

## Intent coordination

atlas intent conflicts reports POTENTIAL_SEMANTIC_CONFLICT for distinct agents' latest intents on matching symbol/API scopes or overlapping file directory scopes. It is advisory, includes differing base-SHA warnings, and never overrides the verifier. Analysis is bounded to 500 active intents and 1,000 risks; exceeding a budget returns an error rather than an incomplete clean result.

## TypeScript reference evidence

Analyzer v4 retains the top-level report contract. Referenced solutions add
`states.*.configuration.projects`, `reference_mode` and `generated_declarations`
with output/source paths, producing config and SHA256. `program_files` lists
original Git inputs only. Cross-project edges carry `via` declaration provenance;
their confidence explicitly distinguishes compiler binding from inferred unique
declaration-name mapping to source. Missing/ambiguous mappings are UNKNOWN.
Dropping a still-present previously analyzed project/source remains UNKNOWN even
if the reduced declared check passes, and cannot authorize landing.

## Snapshot dependency evidence

Analyzer v5 additionally reports `configuration.dependency_context` with source
`git-snapshot`, selected package roots/names/versions, manifest SHA256, used file
hashes and content fingerprints scoped to TypeScript/JSON. Selected non-package
local declarations have path/hash facts. These facts participate in the state's
evidence and changeset fingerprint; they are not registry authentication. Missing
or inconsistent context, untyped static module bindings and exceeded budgets
remain UNKNOWN. No new top-level Go API field or verification permission is added.

## Interrupted-operation recovery

`atlas recover` is a dry-run report. Landing writes an intent event before its Git transaction. Recovery reports unresolved attempts whose current target matches the recorded commit; `--apply` records an `integration.reconciled` observation, never updates refs and never claims proof that the interrupted CAS ran. Changed targets remain unresolved.

Verifier containers carry a repository hash and expiry label (sum of check deadlines plus bounded transport/cleanup allowance). Recovery discovers only matching ATLAS labels, validates full container IDs and re-inspects ownership/expiry. `atlas recover --apply` may remove only those expired containers. Docker unavailability is reported without disabling ref-journal inspection. Scratch directories carry repository ownership and four-hour expiry markers outside mounted source. CLI operations that create scratch candidates have a three-hour deadline; API verification jobs have the same bound. Explicit recovery can remove expired matching directories only after resolving their absolute location as a direct nonsymlink child of the temporary root. Automatic background recovery is not implemented. No automatic crash-cleanup deletion is performed.
## Read-only inspection additions (2026-11-25)
All routes require the existing bearer token, host/origin checks and GET method.
- `/api/v1/branches`: `{branches:[{ref,sha}],truncated}`. Sorted local refs, maximum 500; no checkout or ref mutation. Ref names still must satisfy the existing preflight input validation before submission.
- `/api/v1/policy`: status `missing`, `invalid`, or `valid`, and `approved`. Valid responses include original policy hash, version, immutable image and check index/time budget/argument count. Names and command arguments are deliberately omitted to avoid exposing embedded credentials. This projection cannot be used to reconstruct or approve policy.
- `/api/v1/receipts/:id`: durable receipt with verified ID and digest. Invalid IDs return 400, missing receipts 404, malformed or inconsistent receipts 500. A valid digest is not an identity signature or current landing authorization.

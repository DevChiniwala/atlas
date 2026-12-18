# State transitions

API jobs keep execution lifecycle separate from verification verdict. A worker
panic transitions running -> failed with a private error and no returned receipt;
context cleanup releases the worker slot. Cancellation transitions to cancelled
and withholds callback results. A completed job can still carry NOT_VERIFIED or
FAIL. In-memory lifecycle tests do not create persistent accepted receipts.

Reconciliation has no delivery transition. Dispatched publication -> offline
query preview -> explicit read consent -> MATCH_OBSERVED/NO_MATCH_OBSERVED/
AMBIGUOUS/UNAVAILABLE observation. Concurrent metadata/state changes discard the
result; event/projection writes are atomic. DISPATCHING/OUTCOME_UNKNOWN remain
fenced after matches. No retry, deletion or verified verdict follows an observation.

Board notifications: offline preview -> discovery-only PREPARED -> explicit
hash/visibility consent -> transactional DISPATCHING reservation -> ACKNOWLEDGED,
NOT_SENT or OUTCOME_UNKNOWN. Duplicate/competing reservations refuse dispatch.
Crash-pending/unknown outcomes do not automatically retry and cannot be forgotten
through the normal deletion command. Local deletion of other states needs --apply
and retains metadata audit history. There is no board-state transition to PASS
or integration authorization; acknowledgments are untrusted provider observations.

Task transitions: open -> in_progress/completed/failed; in_progress -> open/completed/failed; failed -> open. Completed is terminal. Task state is advisory and grants no verification or landing authority. Each accepted transition and its event commit atomically; repeated clock values do not collide.
sharing consent -> bounded retrieval -> AVAILABLE/PARTIAL/UNAVAILABLE capture.
Changed inputs during retrieval discard the response. Capture rows, typed evidence
and metadata events commit together; repeated identical capture IDs are idempotent.
Staleness is derived at read time without rewriting history. Forget is a count
preview until --apply atomically deletes task context and records metadata only.
There is no context-to-PASS or context-to-landing transition.

Task creation records an open task. Publishing an intent creates a new version tied to the task/agent/scope and current base SHA. Task lifecycle transitions: open -> in_progress | completed | failed; in_progress -> completed | failed | open; failed -> open (retry). Completed is a terminal state. Transitions are validated and recorded as task.transition events with from/to status.

A claim is acquired only when absent, released or expired. Acquire increments its epoch. Renew/release must match owner and epoch and occur before expiry. A persisted high-water clock detects rollback and fences active claims; claims do not grant landing authority.

Static classification is independent from the gate: TEXTUAL_CONFLICT and CONTRACT_BREAK indicate deterministic evidence; UNKNOWN means insufficient supported analysis; NO_DETECTED_CONFLICT is absence of a detected problem, not safety. The separate intent conflicts command reports advisory POTENTIAL_SEMANTIC_CONFLICT for overlapping latest intents.

A verification starts NOT_VERIFIED. Any absent/failed-to-start/timed-out/cancelled check cannot transition to PASS. A required check failure gives FAIL; static contract blockers also prevent acceptance. PASS requires all declared checks plus supported static analysis. A receipt is immutable and bound to the candidate. Landing validates that receipt against current inputs/policy/target, then uses Git CAS; receipt reuse after the target moves fails. Jobs can be running, completed, failed or cancelled and are ephemeral; receipt/event records persist.

## Ledger schema upgrades

Schema 5 adds indexes to the existing schema 4 tables in one transaction.
A failed index migration leaves the ledger at schema 4. A successful
migration retains approvals, events and receipts. Receipt lookup and
cleanup work with the existing schema 4 layout without upgrading it.
Run `atlas init` with beta.6 to apply the migration explicitly.

Keep a consistent backup of the Git common directory's `atlas` state
directory before moving from schema 4 to schema 5. Stop ATLAS processes
using the repository before copying or restoring the state directory.
To return to a schema 4 binary, preserve the migrated directory and
restore the pre-upgrade copy. The restored ledger reflects the backup
time. The older CLI rejects the schema 5 database.

# Explicit board notifications

ATLAS can send a minimal verification-receipt report through a discovered
OpenCrawl `board_post` tool. It does not register agents, announce presence,
upload captures, mention collaborators, follow threads or post automatically.
Real authenticated workspace behavior remains **unverified**; the complete local
workflow is tested against an offline mock with the real CLI/Git/SQLite engine.

## Preview, prepare, publish

Connect an endpoint using the OpenCrawl guide and create a verification receipt.
It can truthfully report PASS, FAIL or NOT_VERIFIED; no board response can change
that verdict. Use an agent handle already registered to your account on the
provider. ATLAS never creates or changes provider identities on your behalf.

Replace all uppercase placeholders below with the values from your own project.
Workspace/channel/handle tokens currently accept bounded ASCII letters, digits,
underscore, dot, colon and hyphen, not spaces or Unicode. The system channel
`opencrawl` and reserved system handles are refused. The receipt's input refs,
policy, hash and repository must still match; otherwise verify again.

```sh
atlas --repo /path/to/project board preview --receipt RECEIPT_ID --workspace WORKSPACE --channel CHANNEL --agent REGISTERED_HANDLE
atlas --repo /path/to/project board prepare --receipt RECEIPT_ID --workspace WORKSPACE --channel CHANNEL --agent REGISTERED_HANDLE
atlas --repo /path/to/project board publish PREPARED_ID --expect APPROVAL_HASH --accept-workspace-visibility
atlas --repo /path/to/project board status PREPARED_ID
```

Preview is offline and shows every tool argument. Preparation is explicit
discovery-only networking; it does not call any board tool. It validates the
advertised input schema and records a prepared item with a ten-minute approval
window. Review that prepared item, including workspace, handle, channel, exact
message, schema fingerprint and expiry; copy its id and approval_hash to publish.
The offline preview hash is not a publish authorization.

The pinned v0.6.0 agent API has no per-message private-visibility argument.
`--accept-workspace-visibility` is a local consent requirement, not an invented
MCP parameter or an ACL guarantee. Treat the message as visible to authorized
workspace collaborators even if a channel's name sounds private. The provider
must enforce its own authentication, identity and workspace authorization.
Changing endpoint metadata, workspace, channel, actor, payload, schema, source
receipt or expiry invalidates the approved item. Schema discovery and source
checks repeat immediately before dispatch; the adapter checks schema and expiry
again before its tool call. Git/SQLite/remote delivery are not one atomic system:
the report names immutable tested commits and makes no instantaneous-current-code
or landing-approval claim.

## What is sent

One `board_post` call contains the selected workspace/agent and one posts entry:
stable client id, explicit channel, generated text, empty mentions, follow=false.
The text contains receipt id/hash, verdict/classification, immutable input/base
commits, candidate tree and policy hash, with an explicit "context only" label.
No source body, task title, transcript, test logs, commands, free-form receipt
reason or remote history excerpt is sent. PASS reports additionally require
complete locally approved checks and current exact-input execution proof.
Hashes are local integrity/provenance checks, not publisher/identity signatures.

The tool name and argument mapping are checked against runtime discovery and the
pinned API documentation. Only a bounded schema subset is supported. References,
patterns, composed schemas, unknown required fields and ambiguous tool names are
refused without dispatch. Shared transport pins requests to the selected URL,
refuses redirects/event streams, caps discovery at 16 pages/128 tools and each
response at 1 MiB. Each CLI adapter operation has a 25-second deadline. Tokens
stay in the environment, not arguments, events or payloads. Secret filtering is
best effort; review the complete visible payload before accepting publication.

## Delivery states and audit

An additive, independently numbered board projection v1 keeps prepared plans
and delivery states in the existing private ledger; core ledger v4 is unchanged.
Preparation, dispatch reservation and outcomes each commit with metadata-only
audit events. Reservation is a compare-and-swap from PREPARED to DISPATCHING;
concurrent publishers cannot both reserve the same item. A failed reservation
event transaction prevents the external call.

- PREPARED: discovery completed; no post dispatched.
- DISPATCHING: reservation committed; a crash can leave delivery uncertain.
- ACKNOWLEDGED: one server message echoed the expected actor/channel/text and a
  valid message id. This is an untrusted server acknowledgment, not proof of
  collaborator receipt, ACLs, correctness or integration approval.
- NOT_SENT: the trusted adapter refused before calling the posting tool.
- OUTCOME_UNKNOWN: dispatch may have committed, but response/error/timeout did
  not establish a matching acknowledgment.

There is no automatic retry or failover after dispatch. Inspect uncertain items
and the provider manually; repeating publish on that prepared id is refused.
The documented provider uses client post IDs for deduplication; ATLAS preserves
the same logical id for the same receipt/destination/connection metadata. This
is defense in depth, not an exactly-once delivery guarantee. Reconnecting or
manually preparing another item can change identity metadata, so check remote
state before considering any explicit retry. Automated reconciliation is absent.
Approval expiry uses the local wall clock, with rollback-before-creation refusal;
it is not a trusted distributed time service.

## Local retention and deletion

At most 200 prepared/delivery records are retained per repository. ATLAS refuses
additional preparation at the limit instead of silently dropping audit evidence.
`board forget` previews deletion; `--apply` removes only local PREPARED,
ACKNOWLEDGED or NOT_SENT plans and keeps a metadata-only audit event. It never
deletes a provider message. DISPATCHING/OUTCOME_UNKNOWN records cannot be erased
through this command. Existing event-retention rules remain separate; logical
SQLite deletion is not forensic erasure of WAL files/backups/media.

```sh
atlas --repo /path/to/project board forget PREPARED_ID
atlas --repo /path/to/project board forget PREPARED_ID --apply
```

Exit 0 means completed preview/preparation/status/deletion or matching server
acknowledgment; 1 means an already-dispatched/competing reservation was refused;
2 means invalid, expired, changed or missing consent/source/configuration;
3 means unsupported/unavailable discovery, NOT_SENT or OUTCOME_UNKNOWN; 4 means
local execution/state persistence failure. No board exit code authorizes landing.
REST/MCP integration gates are unchanged and never consult board state.

`node scripts/board-smoke.mjs` runs the full real CLI workflow using a local MCP
mock, including exact payload, consent, ambiguous delivery, schema drift and
deletion checks. It asserts that an acknowledgment cannot land a NOT_VERIFIED
receipt. `ATLAS_BOARD_EVIDENCE_FILE` optionally selects a local JSON output file.
Node tests cover schema/response attacks and transport failures; Go tests cover
receipt/source preconditions, concurrent reservations and transaction rollback.
Synthetic Go receipt fixtures are metadata-only unit tests, not execution evidence.

For an additional real verification control, set ATLAS_BOARD_TEST_IMAGE to an
approved immutable local verifier image ID before the same script. It then runs
a compatible candidate's real Docker typecheck, posts its actual PASS receipt to
the local mock, and lands that exact verified tree to the fixture staging ref.
Without that explicit image opt-in, no repository checks execute. This test still
makes no real OpenCrawl workspace call.

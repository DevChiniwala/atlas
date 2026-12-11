# Local REST API reference

The Go server is authoritative. These existing17 routes are served by atlas open
for its selected repository; no Next.js API routes or hosted project API exist.
Source: internal/api/server.go, jobs.go and inspection.go. See [protocol](PROTOCOL.md)
and [JSON contracts](../pkg/protocol/contracts.schema.json).

## Connection and authentication

Default address: http://127.0.0.1:7431. ATLAS_DASHBOARD_PORT selects another numeric
loopback port;0 asks the OS for an unused port. Read the actual startup URL.
The random per-server token is printed to **stdout in the dashboard URL fragment**,
not as a query parameter or raw stderr credential. Treat that URL as private.
The dashboard removes the fragment and uses session storage. Public-hosted pages
discard local tokens and stay in labeled fixture mode.

Except GET /api/v1/health, API requests require Authorization: Bearer TOKEN.
Every route, including health, validates Host and any supplied Origin against
the actual listener address. No cross-origin access is enabled. Authenticated
API requests are limited to120 per minute per server; excess requests return429
and Retry-After:60. Static pages and the anonymous health route are separate.

## Read routes

All are GET requests. Success returns200 JSON; these are field descriptions,
not invented production sample values.

| Route | Successful response / limits |
|---|---|
| /api/v1/health | Object with status:ok and version:1; does not imply verification |
| /api/v1/state | Repository/mode and bounded tasks, claims, events, receipts and fact graph projection |
| /api/v1/tasks | tasks array with id/title/status/created_at; newest200 |
| /api/v1/agents | claims and sessions arrays; up to200 per query |
| /api/v1/changesets | changesets array with session/receipt/commit references; newest200 |
| /api/v1/decisions | decisions array with contract, assessment and supersession state; newest200 |
| /api/v1/graph | Full graph object: sessions, changesets, symbols, edges, decisions |
| /api/v1/graph/affected?path=FILE&name=SYMBOL | affected array of active-session dependency evidence; both query fields required |
| /api/v1/graph/stale | stale_decisions array; past evidence is retained |
| /api/v1/graph/coverage?path=FILE&name=SYMBOL | coverage evidence; both query fields required |
| /api/v1/branches | Sorted local branches with ref/sha and truncated flag; maximum500, no checkout |
| /api/v1/policy | status:missing/invalid/valid and approved; valid adds policy_hash/version/image/check budgets, commands_redacted:true |
| /api/v1/receipts/ID | Full durable receipt after ID/digest integrity checks; not automatic current landing authorization |

The policy projection deliberately omits check names and argv. It cannot reconstruct
or approve policy. Full local receipts contain the declared check/evidence fields
in the protocol schema; avoid publishing private project data from them.
Receipt IDs accept1–128 ASCII letters/digits/underscore/hyphen. Invalid IDs return400,
missing receipts404 and failed integrity500. Missing graph query fields return400;
unavailable database/Git queries return500. Health returns JSON, not an empty body.

## Static preflight

POST /api/v1/preflight requires Content-Type: application/json and this object:

~~~json
{"left":"agent/a","right":"agent/b"}
~~~

The body is limited to4096 bytes; unknown fields, extra JSON or invalid branch
names return400. Supported branch input is1–256 ASCII letters/digits/underscore/
dot/slash/hyphen, beginning with a letter or digit; Git performs further checks.
Wrong content type returns415; wrong method405. Candidate preparation failures
return422 and analyzer execution failures500. Completed analysis returns200 with
the CLI report shape. A conflict or UNKNOWN verdict is data within that report;
HTTP200 is not a semantic or verification PASS. This operation runs no project tests.

## Approved asynchronous verification

POST /api/v1/verify uses the same validation plus explicit execution consent:

~~~json
{"left":"agent/a","right":"agent/b","approved":true}
~~~

Missing approval returns403. A missing, invalid or separately unapproved policy
returns422. The user must first review and approve the exact local policy with
the CLI; this body does not approve arbitrary commands/images. One running job
is allowed per server; concurrent verification returns429.

Accepted jobs return **202**, with id and state:running. They continue under the
server context after the POST ends and have a three-hour deadline. Poll:

| Operation | Behavior |
|---|---|
| GET /api/v1/jobs/ID |200 JSON with id/state and optional receipt/error |
| POST /api/v1/jobs/ID/cancel |202; requests cancellation, then poll for terminal state |

States are running, completed, failed or cancelled. A completed job may contain a
FAIL or NOT_VERIFIED receipt; inspect its verdict and required checks. Cancellation
is a request, not a claim that every detached descendant or remote request ended.
Unknown jobs return404, unsupported methods405. There is no POST-to-job-ID cancel
route, and no documented left/right/started response fields. Jobs are bounded
process memory and do not survive restart; events/receipts are durable.

## Errors and authority

Most handler errors are short plain-text bodies from http.Error, even though
successful responses are JSON. Callers must inspect status and handle malformed
or unavailable responses. Verbose logging identifies operations without recording
raw request fields or backend errors. This is not a transcript capture facility.

Task lifecycle updates are CLI-only; the HTTP task route remains read-only.
There is no HTTP landing/override endpoint. A local token, task completion,
historical context or board acknowledgment cannot replace a current accepted
receipt and explicit staging landing. The server stays local; container isolation
is defense in depth, and no unverified execution falls back to the host.

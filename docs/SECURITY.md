# Security boundaries

## Public beta hosting boundary

The marketing website serves public static content and labeled fixtures. It does
not host the Go API or upload local project state. Actual anonymous checks confirm
that its dashboard clears synthetic stored/fragment tokens and makes zero API
requests. Publication/provenance verifies build origin; it does not certify security.

The post-launch static Worker adapter is a deployed and verified remediation for the
five missing hosting headers. It adds per-document script-hash CSP and GET/HEAD
delivery without an API, secrets, remote fetches or storage. Inline CSS remains
allowed; unsafe inline/eval JavaScript does not. Actual hosted protection must
be checked with `hosted-smoke.mjs --require-headers`; version 4 passes actual
hosted checks and all 97 byte hashes. `hosted-integrity-smoke.mjs` additionally
proves normal zero CSP violations and a separate blocked inline-script control.
Cache-Control no-transform prevents documented Cloudflare JSD insertion/ETag
removal, preserving payload integrity without zone-setting changes. This is not
a security certification; inline CSS remains allowed for the existing UI.

On 2026-12-04 before this remediation the actual host omitted HSTS, Content-Security-Policy,
X-Content-Type-Options, Referrer-Policy and Permissions-Policy. These are observed
hardening gaps. Available Sites controls do not document a custom response-header
setting; generic Cloudflare asset rules are not proof of support in this host.
Local Go-server security headers are a separate boundary and must not be used as
evidence for the public website. See beta-hosted-smoke.json and WEBSITE_DEPLOYMENT.md.

Intent publication distinguishes an absent claim from unavailable/corrupt claim
storage. Query/Scan failures return a fixed typed error, publish no intent and
preserve prior versions; the CLI reports environment exit 4. Raw SQLite field
values are not returned by this failure path. Lease claims remain local advisory
coordination; this change does not add identity authentication or replace landing.

Portable snapshots reject reserved device aliases, control/DEL characters and
invalid UTF-8 before analysis/materialization. Dependency import rejects device
aliases as well, including the console-handle names. These conservative checks
cover the tested names and do not certify every filesystem namespace or OS alias.
Regression fixtures construct Git objects without creating device-named files.

Legacy OpenCrawl notification/enrichment callbacks cannot use saved connection
metadata as consent. They make no network requests and return no caller-provided
payload, even when the endpoint advertises posting/search tools. Supported
retrieval and publication require the existing query/destination-bound CLI
preview/consent workflows. Removing the legacy sessions also removes their
double-close paths. This does not verify remote provider identity or ACL behavior.

Unsupported JSON fingerprint inputs yield a private error and no usable digest.
Hash's empty sentinel cannot authorize approval or landing; existing valid JSON
hash bytes are unchanged. Facts reject invalid/empty raw JSON and roll back the
entire write batch. Pruning preserves current receipt inputs/base/candidate and
critical events, aborting atomically on malformed receipt JSON. Intent timestamps
and lease expiry/audit timestamps use a single sampled instant per operation;
lease clock-rollback fencing and SQLite write serialization remain in force.
These are local integrity checks, not signatures, authenticated agent identities
or protection against an unrestricted same-OS-user database writer.

API verification worker panics become private failed jobs and cancel their
context; cancelled jobs expose no returned receipt. Lifecycle unit stubs are not
persisted execution evidence. Ledger list responses check scanning, iteration
and JSON validity before writing a response; failures discard partial data and
return a private error. This is not a guarantee against process OOM, kernel
failure or a filesystem snapshot across multiple independent queries.

Policy configuration is read through root-relative directory/file handles with a
64 KiB plus one-byte overflow budget. Observed symlinks/reparse points, special
files and identity/metadata changes are refused. Unix opening is nonblocking to
prevent FIFO replacement waiting for a writer. Handles constrain path traversal;
this is not an atomic snapshot against same-privilege writers, a stalled-filesystem
deadline or a physical-origin assertion about hardlinks/mounts. Content policy
approval and immutable verification/landing checks remain the authorization gate.

Board reconciliation has a separate exact-query read consent boundary. Only the
pinned board_list/board_read operations are callable, with bounded discovery,
one page/ID and no write fallback. Remote text is compared in memory then discarded;
metadata observations remain untrusted, including exact matches. No matching
record proves the outcome of a particular identical attempt; no bounded absence
permits redispatch. Original connection/state changes invalidate reads. Provider
read-only hints are required but are not trusted authorization or a guarantee of
server behavior. Local observation hashes are not identity signatures.

Board publishing is an explicit external write with exact canonical argument,
destination, runtime schema and expiry binding. Receipt checks and a SQLite CAS
reserve precede dispatch; missing consent, changed evidence or failed audit event
prevent sending. No raw source, transcripts, logs or free-form reasons are posted.
Provider ACKs are untrusted echoes, not signatures or gate approvals. Workspace
visibility consent cannot enforce a remote ACL; real authentication/permissions
remain unverified. Ambiguous writes cannot automatically retry or be erased by
normal local cleanup. Local hashes/SQLite do not defend against an unrestricted
same-OS-user adversary. No direct-message/private ACL is invented. Details and
retention/clock/transport limits: BOARD_NOTIFICATIONS.md.

Task-context retrieval is explicit and preview-hash-bound. Queries contain only
reviewed file/symbol tokens; no task title or source body is uploaded. The new
adapter pins every HTTP request to the selected endpoint, refuses redirects/SSE,
and uses restricted primitive schema validation without remote refs/regex/output-
schema compilation. Excerpts are untrusted, bounded and redacted before retention.
Current-session exclusion and remote versions remain unknown when not established;
cache data does not prove current remote access. Context deletion is logical SQLite
deletion, not forensic erasure from WAL/backups. No board/capture call is made and
context cannot authorize verification/landing. Existing legacy adapter limitations
remain distinct; see OPENCRAWL.md for opt-in, timeout, retention and trust details.

Assets: source code, repository refs, verification policies, local ledger, logs and provider credentials. Untrusted inputs include repository content, agent events, MCP responses and web requests.

Preflight runs trusted Git and the bundled compiler only. Candidate Git has isolated configuration, disabled hooks, disabled lazy fetches and no configured custom merge drivers. The source checkout and refs are not modified. Symlinks and submodules are unsupported and result in UNKNOWN.

`internal/gitops/driver_test.go` checks this boundary against actual custom
drivers configured in repository, temporary global-file and process scopes.
Each fixture includes a native-Git positive control that must execute a benign
Go helper. ATLAS must instead report the textual conflict, never invoke that
helper, and preserve the active HEAD and untracked files. The test changes no
real user's global configuration and needs no provider or container.

Configuration inheritance and globs read only snapshot paths. The analyzer does
not follow host configuration files or execute JavaScript configs/plugins.
Configuration size/count and snapshot path-depth budgets fail closed. Compiler
trace output is suppressed to preserve the structured JSON channel. A pinned
internal compiler file-matcher adapter rejects unsupported toolchain versions.

Verification is opt-in through an approved policy hash and explicit verify invocation. A local Linux Docker engine runs nonroot with network disabled, no-new-privileges, dropped capabilities, read-only rootfs, bounded memory/CPU/PIDs, and timeouts. Git blobs stream into a 256 MiB `/work` tmpfs; no host source directory or Git metadata is mounted. Binary bytes and Git 0644/0755 modes are checked against the host-bound manifest before and after checks. `/tmp` is limited to 64 MiB and noexec; total memory/swap is capped at 512 MiB. Tmpfs is not a promise that host swap or VM storage never contains data.

The approved image must contain `/opt/atlas/runner`. Child stdout/stderr is bounded data, separate from runner control responses. The runner disables dumpability to protect its control descriptors through `/proc`, kills the check process group and refuses surviving processes. Container death, unsupported images and incomplete control responses yield NOT_VERIFIED. Remote Docker contexts are refused; Docker Desktop's local named pipe is supported. Rebuild the image and explicitly approve its new digest when upgrading. Legacy receipts remain readable but require re-verification to land under the new execution profile. This is defense in depth, not hostile multi-tenant isolation. Logs are capped and common credential patterns are redacted; redaction is best effort, not a guarantee for arbitrary secrets emitted by tests.

Dependency lookup never consults untracked host packages, imports package scripts,
fetches registry data or reconstructs lockfiles. It uses committed snapshot bytes
and bounded manifest/declaration/configuration fingerprints. Same-name/version
copies with differing typed/configuration content and untyped static imports are
UNKNOWN. Package metadata is untrusted provenance, not an authenticity or license
attestation. The separate explicit [dependency importer](DEPENDENCY_IMPORT.md)
reads only a user-selected source root and selected package files. Apply requires
the reviewed preview hash and a fresh vendor destination; it changes neither
the Git index nor tsconfig. Source and destination accesses use os.Root; escaping
package links, selected-file links, special files and nonportable paths are refused.
Notices are retained, but their presence is not proof of legal compliance. No
implicit capture, registry/install/lifecycle execution or runtime bundling occurs.

Reference analysis uses a closed compiler System and bounded in-memory emit
callback. It never runs project build scripts or emitted JavaScript, writes host
outputs, or loads host project/config files. Tracked declaration/build-info
outputs are hidden until regenerated; declaration hashes and source mapping
provenance remain evidence, not authorization. Cyclic/escaping graphs, output
collisions/budget exhaustion and ambiguous mappings yield UNKNOWN. See
TYPESCRIPT_ANALYZER.md for exact limits. The isolated verifier still runs only the
separately approved argv and preserves its exact-input checks.

OpenCrawl rejects credential/query/fragment URLs before probing and stores only successful connection metadata under Git common-dir. Diagnostics never print that endpoint. Legacy tracked connector configuration is ignored; see OPENCRAWL.md for migration. No histories or model calls are enabled by these changes.

Landing accepts only receipt-bound staging refs under refs/heads/atlas/. Symbolic and checked-out targets are denied. Input refs and the target old OID are checked in one Git ref transaction. Receipts are local tamper-detecting hashes, not authenticated signatures. Same-user unrestricted agents are outside the isolation boundary and can bypass ATLAS using Git directly.

Known hardening gaps: exhaustive power-loss testing of recovery (landing journal, expired-container and owned scratch recovery are implemented), external concurrent policy-file edits, exhaustive Windows filename semantics, and full hostile-container adversarial coverage. Do not treat this development build as production ready.

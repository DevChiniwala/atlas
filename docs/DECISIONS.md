# Engineering decisions

## 2026-12-16 — freeze the server's selection before accepting a job

The v1 API transmits branch names and an explicit execution decision.
Previously the background worker could choose a new commit after the
client had already received its job ID. Reserve the job slot, release
the mutex and read both tips within five seconds. Keep the admitted
policy and compare its parsed hash and the ordered commit pair when the
worker prepares the candidate. A mismatch fails before verification.
This preserves existing request and polling contracts, including duplicate
submission and cancellation behavior. The browser still needs to compare
its own reviewed inputs. Closing that earlier gap requires an opt-in
protocol change.

## 2026-12-16 — separate offline UI coverage from execution proof

A browser check must never inherit a recorded repository path by default.
Create fresh inputs and a new ledger. Keep the policy unapproved during
offline tests and assert zero verification submissions. The explicit
approved path uses an existing verified fixture's Git objects and policy,
checks the exact policy digest and runs on an independent staging target.
Only a fresh passing job matching the original inputs and the stored
receipt can satisfy that test. Browser reports distinguish the modes.

Use the same input diagram and receipt viewer for local results and
labeled examples. Keep view state in a short allowlisted query parameter,
keep credentials out of links and preserve sample isolation across reloads.
Filter the loaded history in memory. This avoids a protocol change and
leaves full-ledger paging as separate work.

## 2026-12-14 — use the system ZIP reader on Windows

Windows packages are ZIP files. The published package step succeeded in
PowerShell but the upgrade step using the same bytes failed in Git Bash.
The local comparison confirmed that GNU tar could not list that ZIP. Use
the Windows system reader for both package and upgrade smoke tests.
Keep the tagged package script self-contained so a published archive
can still be exercised with the harness from its own source commit.
Unix packages continue to use tar with gzip.

## 2026-12-14 — test the interactive area across the footer breakpoint

The mobile screenshot looked legible while the Documentation link's
interactive height was just 12 CSS pixels. Check bounding boxes for all
three links in both themes. Test either side of the 600px layout change
and keep a visible keyboard focus indicator. The local dashboard bundle
must retain its indexing restrictions even when testing publication
metadata with a separate export.

## 2026-12-14 — distinguish policy diagnosis, approval and proof

A new developer could see a valid policy yet have no image or approval.
Running validation or rejecting an approval could initialize a database.
Repeated initialization also reported false for an approved policy.

Use a read-only approval lookup that distinguishes no record from failed
access. Validate the action and explicit consent before writable access.
For reviewed automation, compare the optional expected fingerprint with
the same parsed policy used for storage. A different digest must leave
approval untouched. Existing explicit approvals without a fingerprint
continue working for compatibility.

Probe only the configured local Linux engine. Restrict inspection to one
validated image ID. Never print arbitrary check names, arguments or raw
engine output. A successful diagnostic reports setup prerequisites and
always retains `NOT_VERIFIED`. The CLI remains the only approval surface.
The HTTP and MCP request contracts are unchanged.

## 2026-12-13 — carry a reviewed pair through verification

A developer should be able to investigate a break, run the approved checks
and reopen the exact evidence without retyping long refs. Use existing v1
requests, explicit one-run consent and a fresh comparison before posting.
A changed pair or policy invalidates consent. The receipt panel shows
post-submit drift because a client cannot pin the server's later ref lookup.
Do not resubmit on reload or treat graph coverage as permission to land.
See [protocol limits](PROTOCOL.md#review-and-recovery-in-the-dashboard).

Group visible symbols by recorded session and adapt columns to the available
width. Native buttons, a table, paging and cross-page links keep provenance
available at 320px and with a keyboard. A 75-symbol browser fixture exercises
selection changes. Client paging leaves the [v1 payload cost](BENCHMARKS.md#dashboard-read-cost)
unchanged. An opt-in summary API is a separate decision.

Hosted checks have two explicit profiles. Site 8 still shows the terminal
directly. The next export requires a disclosure in the Product Lab. Preserve
both checks and pin the manifest independently. A failed new-interface gate
cannot fall back to an old profile.

## 2026-12-13 — one integrity rule for stored receipts

Use the exact row key and typed SHA-256 digest in every stored-receipt reader.
A valid receipt placed under another key can misidentify the user's choice.
The shared internal receipt package lets graph coverage validate historical
passes without importing the verification engine and creating a cycle. The
CLI opens receipt state read-only. The dashboard takes a single read
transaction for its projections and rejects an inconsistent receipt window
before writing a response. This preserves v1 fields and the newest-first order.
It trades some extra validation cost for agreement with the detail route.
Individual intact receipts remain readable if another row is damaged.
See the [measured cost](BENCHMARKS.md#dashboard-read-cost). Local hashes
cannot establish authorship or constrain someone who can rewrite the ledger.

## 2026-12-12 — combined PR review and recoverable cleanup

Preserve original PR48/49 commits in a codex integration branch and check their
combination. Update every stale headline consumer instead of weakening browser
checks. Apply the declared font and prove it loads; verify exact Geist1.4.2 bytes
and its full OFL notice. Terminal diagrams are illustrations, not API captures:
approval needs configured checks/image, and conflicting refs cannot pass without
new compatible inputs. Close unsupported Node26/TS7 proposals and exclude their
automatic major migrations while retaining patch/minor proposals. Preserve local
unfinished bytes/patches in private backups and named stashes before cleaning
working trees. Keep unmerged work recoverable; prune only verified merged or
explicitly rejected refs after an archive and exact ref checks.

26. CI artifacts must describe the current job, not checked-in historical files.
Use a fresh, ignored job-start marker and require matching source, time,
platform, successful commands and static/Docker phase before collecting native
package or publication proof. Preserve original report hashes; do not issue a
verification receipt from this collector. Upload browser evidence only from the
Linux job that actually ran it. Name each Docker phase and keep its full checks
and consent environment. Run feature CI through PRs and retain master push CI,
avoiding duplicate feature contexts that unnecessarily delay protected merges.

25. Public-source access follows the completed history/artifact/privacy audit;
beta packages and Site publication remain separately gated. Protect master with
strict GitHub-Actions-bound checks, mandatory PRs and conversation resolution,
including administrators, without force pushes or deletion. This single-owner
repository has no independent GitHub approver configured: approval count zero
does not imply independent review. Preserve that limitation rather than issuing
self-approval or bypassing a required check. Initially require the three checks
present on the existing PR stack; add the new security check after those PRs
integrate. Do not weaken protection to unblock a failed or stale check.

24. The first public target is v0.1.0-beta.1. Publish an audited, unannounced source
candidate before relying on public CI; tag and announce only after the exact
integrated source passes. Runtime packages still require Node/pnpm. Public static
dashboards ignore auth tokens and cannot enter live mode; loopback API authority
remains in Go. Published download links require an explicit build flag and exact
versioned assets. A tag must equal the declared version and current remote master,
with a clean checkout. Local checks, static metadata and cross-compilation do not
constitute a release, provider verification or native runtime evidence.

23. A failed claim lookup is not evidence that no lease exists. Return a private
typed error and abort intent publication; map it to environment exit 4 without
leaking corrupt field values. Preserve no-claim and recovery behavior. Precompile
the unchanged API branch pattern and the portable device patterns. Close the confirmed
portable-name gaps using a conservative cross-platform policy; keep positive
Unicode/name cases and exercise unsafe names as Git objects, never host devices.
The original review has explicit fixed/superseded/false-positive dispositions;
source closure is not a CI result, independent approval or merge authorization.

22. Retire legacy automatic OpenCrawl callbacks instead of repairing their
unnecessary remote session lifecycle. Successful endpoint discovery is not
consent to transmit a task or contact a server on a later notification. Preserve
the old export names as local refusals with explicit migration instructions;
do not return pseudo-publication payloads or invent an override flag. Keep the
implemented context/board consent workflows and low-level explicit search client.
An optional advertised query property still accepts an explicitly supplied query;
requiring it to appear in `required` would reject valid schemas. No dependency,
Go API/CLI schema, database migration or remote tool mapping changes.

21. Preserve valid JSON fingerprint bytes and introduce HashChecked at generic
persistence boundaries. Unsupported values return a private error, not a panic
or SHA256 of failed encoding. Hash's empty sentinel is invalid: approval lookup
and landing reject it explicitly. Current callers hash typed strings/slices,
policies, receipts, or decoded JSON evidence; board normalization already guards
its own errors. Facts must additionally validate the stored RawMessage bytes,
because nil marshals to null but is empty when converted directly to a string.
Retain current receipt input_shas via json_each with text-only entries, avoiding
SQL NULL poisoning in orphan cleanup. No schema migration or hash version change
is required. Sample intent time once; sample lease time once after acquiring the
existing write serialization and reuse it for expiry, clock fencing and audit.

20. HTTP ledger lists are materialized and validated before publishing a response.
Scan/iteration/malformed-JSON errors discard partial results. A worker panic is
an unsuccessful job with no exposed receipt, not a process-level crash or
permanent running slot. Decide cancellation before context cleanup and withhold
cancelled results. Private lifecycle callbacks make these cases testable without
inventing accepted execution evidence; the production callback remains the real
Git/verification engine.

19. Local MCP tool failures return fixed isError messages, not raw unexpected
process output or parser exceptions. Only object JSON reports may populate
structuredContent. Exit 1/3 domain reports retain their semantics; unexpected
exits and process limits never become a PASS report. Git remains authoritative
after early branch syntax checks. Test the actual stdio/CLI path from packages
in addition to injected executor cases; keep provider execution absent.

18. Verification policies must not use an unbounded read before size validation.
Use Go 1.27 root-relative handles, metadata/identity checks and a 64 KiB+1 reader.
Reject observed links/reparse/special files and use nonblocking Unix opening.
Root resolves traversal internally; O_NOFOLLOW alone is not treated as an atomic
Root-level prohibition. Mutable regular-file data is still not a filesystem
transaction; approval hashes bind the resulting policy. No new dependency.

17. Next.js source build/dev commands use a project-scoped CLI wrapper with
NEXT_TELEMETRY_DISABLED=1. This enforces the privacy default on Windows and Unix
without changing global preferences or requiring a shell-specific environment
prefix. The wrapper forwards interruption and propagates exit/error status.
Runtime distribution remains static assets plus the local Go server.

16. Benchmark predictions must be measured, not fixture assumptions. Pin source/
input hashes and actual Git path/merge results; retain compiler oracles separately
from integration receipts. Invalid baselines and unsupported analysis are explicit
controls, not semantic false positives or successful verification. Optional
approved container checks provide the atlas-verified comparison; missing checks
never become PASS. Quantiles remain descriptive, with no stochastic-agent,
OpenCrawl-effect or productivity inference. Current release evidence has one
canonical map; superseded status prose is retained as historical records.

15. Board reconciliation records observations rather than promoting delivery.
Pinned provider reads expose server IDs and actor/channel/text, not client post
IDs. Therefore matches cannot identify which duplicate attempt committed, and
bounded absence cannot justify resending. Preview/consent binds exact read scope
and original metadata; only board_list/board_read are callable. A separate
observation projection v1 preserves core/dispatch schemas and atomic metadata
lineage. Reconciliation cannot authorize a write or integration. Latest 20
observations are projected; earlier metadata events remain available for audit.

14. External board delivery has a separate consent/state boundary. Generate only
receipt metadata, bind the approval to exact canonical tool arguments, destination,
connection, runtime schema and expiry, then atomically reserve before dispatch.
Unknown outcomes cannot automatically retry or be forgotten. Server echoes are
untrusted acknowledgments, never gate approval. Visibility consent is explicitly
workspace-wide because the pinned API has no per-message private ACL parameter.
Share the endpoint-pinned raw MCP transport with context retrieval, preserving
its tests, and leave Claude's legacy client/board files untouched. Component board
migrations are independent of core v4. No new dependency or remote account setup.

13. Task-bound history is explicitly previewed and fetched, never implicit in
task creation/preflight/verification. Pin consent to query/scope/HEAD/connection,
retain bounded IDs/excerpts with provenance in an additive component projection,
and attach cache data only through an optional CLI flag. No remote acknowledgment
can influence gate decisions. Use restricted primitive schema mapping with public
SDK requests rather than compiling arbitrary remote JSON schemas. Keep the new
adapter separate from the existing client/board modules under Claude's pending
review PR #11; this avoids overlapping file ownership. Defer refactoring until
that review is integrated. Actual provider compatibility remains unverified.

Core follow-up: connector metadata belongs under Git common-dir, shared by linked
worktrees. URL credentials/query/fragment are refused before discovery. Legacy
working-tree config is ignored rather than copied because it may contain secrets.
Only successful discovery atomically replaces metadata; diagnostics omit endpoints.

Exact execution uses a trusted Go runner in the explicitly approved image and
streams regular Git blobs into Linux tmpfs. Host permissions cannot represent
Git executable modes portably, especially on native Windows. Receipt proof now
binds the manifest/profile; old receipts stay readable and must be reverified.
No new Docker SDK dependency is needed. Same-container controls are defense in
depth, not a hostile tenant boundary.

Receipt/event/graph persistence is one SQLite transaction shared by every entry
point. Analyzer v2 supplies exact source/target identities; legacy ambiguous
references get explicit module scope, never an arbitrary function. Migration v4
adds provenance while leaving historical unknowns unknown. Provider sessions are
observations of Git worktrees, not authenticated liveness claims. Decisions bind
real contracts and incomplete outcomes remain UNKNOWN. Coverage lists passing
receipts only. Projection runs on verification, without background watchers.

1. Apache-2.0 for original ATLAS code, selected by the owner. Native Git is an executable dependency, not vendored source. No upstream project has been rebranded.
2. A private bare repository references the source object directory read-only. Git writes candidate objects only there. Source refs are updated only by explicit land. Initial support is two local branches with one merge base.
3. Static analysis uses the bundled TypeScript 6.0.3 compiler with an in-memory filesystem. It never imports project JavaScript or compiler plugins. Analyzer v5 supports repository-local JSON inheritance, file selection, aliases, bounded project-reference solutions and snapshot-provided config/type packages. Unavailable dependencies and other documented limits remain UNKNOWN; see TYPESCRIPT_ANALYZER.md. The exported-but-internal file matcher is version-guarded and checked against native compiler selection rather than replaced with approximate glob logic.
4. Verification requires a separately approved policy hash and immutable local Docker image ID. No auto-pull and no host execution fallback. Every configured check is required. Container isolation is defense-in-depth, not a hostile multi-tenant security boundary.
5. Staging must be absent or an ancestor of both input heads. Advanced staging content requires rebasing before verification, preventing silent omission of target changes.
6. Receipts are hashed local records, not signatures. A process with unrestricted access as the same OS user can alter the database or Git refs; ATLAS protects its controlled landing workflow, not arbitrary direct Git commands.
7. Source file changes by verification checks invalidate acceptance. Additional build outputs may be created in the disposable candidate directory. No host Git metadata is mounted into the container.
8. SQLite WAL is local single-host state, not distributed coordination. Migrations refuse unknown newer schema versions.
9. The same static export serves marketing and the local dashboard. Public metadata requires an explicit HTTPS build origin; local builds discourage indexing and the dashboard always carries noindex. A sitemap lists only public routes. Crawler directives are not access controls. External hosting and its headers are configured separately from the loopback Go server.
10. Reference analysis uses the public solution builder and a closed System, forcing fresh in-memory output while preserving each project's compiler options. No cached declaration/build-info file proves current source. Generated-declaration references map to original source only through unique declaration-name lineage with explicit inferred-mapping provenance; ambiguity is UNKNOWN. Native fresh-build parity, stale-output and dropped-project fixtures cover this choice. This avoids private source-redirect compiler hooks, flattened project options and invented graph locations.
11. Dependency context is reviewed Git content, not an implicit host install or registry identity guarantee. Keep the native compiler resolver, preserve TypeScript 6's empty default ambient list, and honor explicit type/config selection within the snapshot. Record versions and scoped byte hashes; reject differing same-name/version copies before compiler deduplication can conceal them. Automatic importing and lockfile reconstruction remain absent. Hashes do not establish package authorship or license compliance.
12. Dependency import is a separate explicit command, preview-first and SHA256-pinned on apply. Bundle only named local declarations, strict JSON configs and retained notices into a fresh vendor/atlas-deps/NAME/snapshot tree. Preserve package manifests verbatim; execute no scripts and change neither Git index nor tsconfig. Users configure native TypeScript paths/extends/typeRoots, review redistribution terms and commit the same bytes used by both analyzer and verifier. This avoids a mutable private-cache overlay that could disagree with executed code. Standard-library os.Root fences traversal; package links must stay inside the selected root, selected files and destination components cannot link. Reserve a new destination exclusively and publish its complete snapshot child by rename. Power-loss durability, hostile same-user isolation, automatic transitive resolution, runtime bundling and legal certification are outside this feature. import.json records capture-time provenance; later Git edits are independently fingerprinted and do not silently rewrite history.

13. Public-site headers use the documented Sites Worker ESM contract, embedding
the original bounded static export with a per-HTML script-hash CSP. This avoids
invented hosting fields, unsupported `_headers` assumptions, SSR or a new host.
The existing public Site and local Go API remain separate. Browser/hash/header
checks must precede deployment; local evidence does not establish live headers.

14. Native beta validation downloads immutable published packages rather than
rebuilding substitutes. Pin recorded sizes/hashes plus exact source/workflow
attestations, verify runner architecture, run the original tagged check script
and retain source-bound CI artifacts. Standard public runners cover both Linux
architectures, both macOS architectures and Windows AMD64 without billing edits.

15. Byte integrity includes the actual hosted payload. A live version-3 probe
found Cloudflare JSD HTML injection and removed ETags despite passing UI/header
checks. Use the documented Cache-Control no-transform directive rather than
removing unexpected HTML from assertions, broadening CSP or changing zone-level
security controls. Version-4 live proofs check all original hashes, HTTP behavior
and a negative inline-script control. This does not certify hosting security.

16. Git configuration isolation needs an automated execution probe, not only
an environment assertion. Reuse the compiled Go test executable as a harmless
merge driver and exercise repository, temporary global-file and process settings.
Native Git must invoke the same driver and resolve the fixture as the positive
control; ATLAS must preserve the textual conflict and leave the checkout intact.
This requires no Node installation, third-party helper or platform-specific shell
script. The fixture uses spaces, Unicode and a quoted marker path. A temporary
unsafe-root mutation must fail the regression; production bytes are restored
exactly and that mutation is never committed or released.

17. Published native verification requires an explicit tag/source pair at its
executable boundary. Missing inputs must refuse before Git/network access and
invalidate stale success; manual dispatch has no default. PR checks use the
reviewed beta.2 pair, while legacy pure helper defaults and beta.1's immutable
identity remain available for historical fixtures. Dispatch protected master
to execute the corrected harness, not an older tag's immutable implementation.
Support templates reuse committed Claude work from 911723006f41af773ef6c61ea0dee6866d34eeba,
with privacy/reproduction guidance adapted here. This integration changes neither
that branch nor its unrelated task/API/UI work; no new dependency or license is added.

18. Bound Codex streams with Go-owned OS copy pipes, a one-second WaitDelay and
an independently closable reader. WaitDelay cannot protect a caller synchronously
scanning StdoutPipe before Wait starts. Cancellation closes the reader; parser
failures kill the controlled process and release blocked copies; inherited-pipe
timeouts remain failed sessions, even after a completed-turn event. This does
not promise process-tree or remote-request termination. Fake Go test executables
hold inherited streams until after each assertion, avoiding model quota and
platform-specific shell helpers. Read the linker's main.version value and assert
both spellings in the actual extracted native package. These runtime changes and
the Go1.27.5 security pin require a new beta.3; previous releases remain immutable.

Keep the Node runtime on supported22.x and select the verified22.24.0 security
release for the same candidate. Pin its official verifier image digest, align
native/source/release workflows and installation guidance, and test separately
from earlier22.23.5 runs. This stays on supported22.x rather than upgrading TypeScript or
MCP SDK upgrade. Runtime archives do not redistribute Node; user execution
policies remain explicit and old approved-image receipts are not rewritten.

## 2026-12-11 — harden reviewed task transitions and contributor tooling

The PR40 refactor retains the current linked-version and bounded-stream fixes.
Task transitions use fresh opaque event keys rather than wall-clock identity,
so retry cycles at repeated timestamps preserve lineage. Status and event remain
one SQLite transaction; missing rows/invalid transitions are usage errors while
storage failures are execution errors. Task completion is advisory, never a receipt.
API query diagnostics record fixed operation names, excluding raw request/backend
values. Regressions reproduce the original fixed-clock and privacy failures.

Keep Makefile lint on existing Go vet/web formatting. Remove the binary-only
installer, unbounded clean target and unexecuted ESLint/golangci configurations;
they must not be represented as validated tooling. Complete runtime packages are
the supported installation layout. Broader lint adoption needs its own pinned
tool/version audit and actual execution, not configuration-only scaffolding.

## 2026-12-11 — review related CI action majors as one candidate

Integrate original heads of PRs #24–#27 into a codex review branch and test the
combined workflows once through normal protected CI. This preserves ancestry and
avoids treating four independent green runs as proof of their combination.
Retain full SHA pins, runtime/security policy and existing public runner matrix.
Make go.sum cache keys, disabled Node package caching and ZIP artifact format
explicit to preserve the verifier/proof collection boundaries across action majors.
No release tag, asset replacement or Site deployment is part of this update.

## 2026-12-11 — review the actual combined dependency and product source

Keep React and DOM on identical19.3.1, group future React proposals, keep supported
Node22 typings and preserve TypeScript6.0.3 Compiler API. PR28/30 remain held with
reproducible reasons; do not include their incompatible heads merely to close them.
Original29/31/39/40 heads are retained, with reviewed fixes and accurate guides.
Root-relative init follows the same observed-alias boundary as policy reads.
Published beta.3 assets and Site6 are immutable separate sources. New source
changes need their own clean build, local checks and normal protected CI.

## 2026-12-11 — new beta for the reviewed product fixes

Declare beta.4 in its own codex worktree after PR45, preserve all old tags/assets,
and use the unchanged protected/new-tag release workflow. New source evidence
cannot replace published checksums, exact-source attestations or native execution.
Keep the beta.3 PR compatibility pin until beta.4 has actual native-five evidence.
Public-site identity/design/audience and Site6 proof remain separate. Paid provider
trials and remote context remain opt-in/unverified; no dependency major is added.

## 2026-12-11 — promote only actual published beta.4 evidence

Select beta.4/source 619f3e4 in native PR compatibility after the actual five
published archives pass digest/source/timing-bound native checks. Preserve explicit
manual inputs, least-privilege workflow permissions and all prior release assets.
Publish Site version 7 from the exact released-source public export through the
existing separate Site repository and retained builder. Verify deployed bytes,
headers, CSP denial and browser behavior independently of local build success.
Keep the 238-component published SBOM distinct from the 237-component Windows
candidate inventory; structural schema success does not assert format annotations.
This tooling/docs promotion still requires its own current-head CI and protected
merge. It does not create another runtime tag or authorize provider/history calls.

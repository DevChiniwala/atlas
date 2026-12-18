# Upstream audit — 2026-11-24

## 2026-12-19 — foundation lint and dependency notices

The workspace pins ESLint 10.16.0 and @eslint/js 10.0.1. Its supported Node 22
runtime satisfies the [ESLint requirements](https://eslint.org/docs/latest/use/getting-started/).
The recommended rules cover the project's executable JavaScript modules.
The existing frontend formatting gate remains. The formatting audit found
82 existing JavaScript files with style differences, which can be handled
separately from the functional launch changes.

Go 1.27.5 requires tooling that can read the compiler's newer export data.
Golangci-lint 2.13.2 reproduced the older reader failure. The
[2.16.0 release](https://github.com/golangci/golangci-lint/releases/tag/v2.16.0)
provides the compatible parser. Linux CI verifies the archive SHA-256
before executing it. `go vet` continues to run on all three runner OSes.
See [third-party notices](../../THIRD_PARTY_NOTICES.md) for the dependency
notice sources.

## 2026-12-13 — local image and prior package checks

The setup diagnostic uses the verifier's existing local-engine check and
[Docker image inspection](https://docs.docker.com/reference/cli/docker/image/inspect/)
with the same ID template as the documented build. It accepts only a
lowercase SHA-256 image ID and verifies the returned ID. The Docker CLI
remains an external prerequisite. No Docker code was copied or bundled.
The Linux CI demo exercises the check with its locally built image.

The optional offline upgrade rehearsal uses [Node 22 SQLite](https://nodejs.org/download/release/v22.13.0/docs/api/sqlite.html)
through the built-in synchronous database API on the pinned Node 22.24.0
runtime. It runs against temporary files and the user's supplied, checksum-matched ATLAS beta.4 archive. The production engine continues using Go
SQLite. There is no new runtime, dependency or license grant in this change.

## 2026-12-12 — font and dependency-major policy review

The pinned Geist1.4.2 npm archive was SHA512-verified against official registry
metadata. Its original variable WOFF2 and LICENSE.TXT match the checked-in font
and full OFL1.1 notice ([byte proof](../evidence/geist-font-verification.json)).
Sources: https://registry.npmjs.org/geist/1.4.2 and
https://www.npmjs.com/package/geist/v/1.4.2. No implementation source is copied.

GitHub's [Dependabot options reference](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference)
confirms dependency-specific ignore rules with version-update:semver-major.
Apply this to runtime typings/Compiler API majors; patch/minor proposals remain
eligible. No provider API is added or invoked.

Inspected official repository files, releases and documentation during this build.

## Hosted response headers — 2026-12-04

Verified [Cloudflare Workers static-asset headers](https://developers.cloudflare.com/workers/static-assets/headers/)
(updated 2026-11-12). `_headers` applies to the supported asset integration, not
Worker-generated responses. The installed Sites reference/API exposes static
directory configuration without a documented custom-header field. Therefore it
does not establish `_headers` support in this host. Actual public response headers
were measured and their absence recorded in beta-hosted-smoke.json; no unverified
hosting API/configuration or new dependency was introduced.

Runtime audit, 2026-12-04: official [Node index](https://nodejs.org/dist/index.json)
identifies 22.23.5 as the current 22 LTS security release; its
[release notes](https://nodejs.org/en/blog/release/v22.23.5) describe HTTP/2/TLS fixes.
The official [Go index](https://go.dev/dl/?mode=json) and
[release history](https://go.dev/doc/devel/release) identify 1.27.4, including
compiler/linker and net/http security fixes. Previous govulncheck exit zero did
not establish that the build toolchain needed no patches. Windows SDK archives
were verified against official SHA256 values. Official Docker manifest indices:
golang:1.27.4-bookworm = ce59b41415e2524ae99926fe1f37ce48ba8c194dcbd2a56a65436cdcefa2bd34;
node:22.23.5-bookworm-slim = be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb.
The verifier template pins both. New Go runtime notices are preserved; historical
benchmark/compiler evidence is not relabeled as upgraded-runtime testing.

Public-beta preparation, 2026-12-04: verified the upstream
[cross-spawn advisory](https://github.com/moxystudio/node-cross-spawn/security/advisories/GHSA-ghv9-86vm-4v8m)
and [7.1.0 release](https://github.com/moxystudio/node-cross-spawn/releases/tag/v7.1.0).
The existing MCP SDK 1.32.2 accepts ^7.0.5; the root override pins patched MIT
7.1.0 without an SDK interface change. Updated unchanged notices are retained.
Npm rates this advisory critical while upstream rates it high; affected Windows
batch-file paths are described upstream, not claimed demonstrated in ATLAS.
Verified official govulncheck 1.10.0 and Gitleaks 8.30.1 documentation/releases;
scanner archives are checked against official release SHA256 values. These tools
are not bundled as product runtime code. Official Action refs were resolved to
commit SHAs. Attest Build Provenance 4.2.2's versioned action.yml confirms
subject-path and its pinned nested action. The CycloneDX 1.6 JSON reference defines
the inventory output; its scope includes installed build/test components and
excludes OS/container completeness. No upstream implementation was copied.

Portable-path closure, 2026-12-03: verified Microsoft's
[file naming rules](https://learn.microsoft.com/en-us/windows/win32/fileio/naming-a-file),
including the documented superscript COM/LPT aliases and reserved control range.
Inspected the installed Go 1.27.1 filepath Windows implementation for handling
spaces before extensions; ATLAS uses a conservative portable rejection policy
across OS versions, not a claim that every Windows version handles every name
identically. Git snapshots also reject DEL and invalid UTF-8 as an ATLAS policy.
No upstream implementation was copied, dependency added or performance result
invented. Actual Git-object tests avoid creating device-named host files.

Legacy callback retirement, 2026-12-03: retained installed MCP SDK 1.32.2 (MIT)
and the existing OpenCrawl pin. No SDK or upstream implementation was copied.
Rechecked the official [MCP 2025-11-25 tools specification](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)
and [JSON Schema object/required semantics](https://json-schema.org/understanding-json-schema/reference/object#required).
Tool arguments use the advertised input schema; optional properties may still
be supplied. A real mock-client regression covers omitted/empty required lists.
The proposed legacy query restriction is therefore not applied. Legacy board
callbacks are now local refusals; they neither guess posting aliases nor open
sessions. Supported explicit workflows retain their existing pinned mappings.
License inventory and dependency pins are unchanged.

MCP response hardening, 2026-12-03: inspected the installed pinned
@modelcontextprotocol/sdk 1.32.2 CallToolResultSchema and stdio transport.
structuredContent requires an object; tool execution failures belong in isError
results. Existing public Client/Server/stdio interfaces are retained. No SDK
source copied or integration API invented; no dependency/version changed.

Policy reader, 2026-12-02: inspected installed Go 1.27.1 os.Root/OpenRoot/Lstat/
OpenFile and Windows/Unix implementation behavior, plus the official
[Root API](https://pkg.go.dev/os@go1.27.1#Root) and
[traversal-resistant APIs explanation](https://go.dev/blog/osroot).
Root confines relative traversal but does not promise physical-origin validation,
an immutable snapshot or general filesystem I/O deadlines. The Unix Root API
resolves symlinks internally even when its first open uses O_NOFOLLOW; use scoped
handles and identity checks, with O_NONBLOCK for FIFO races. Windows reparse
attributes are checked through the documented Win32FileAttributeData. API usage
only; no Go implementation code copied or additional dependency introduced.

Benchmark audit, 2026-11-28: the pinned installed TypeScript 6.0.3 compiler help
confirms --ignoreConfig. The existing public createCompilerHost/createProgram/
getPreEmitDiagnostics APIs provide a strict independent fixture oracle with a
closed generated-source/trusted-library host. This is compiler evidence, not a
verifier receipt. Native Git diff -z and merge-tree provide measured baselines;
no new dependency, provider API or copied upstream implementation is introduced.

Next.js 16.4.6's installed telemetry/storage.js explicitly honors
NEXT_TELEMETRY_DISABLED; [official telemetry documentation](https://nextjs.org/telemetry)
confirms the environment opt-out. Project build/dev set it only in the child process.
The documented Node CLI is resolved from the existing pinned installation. No
global `next telemetry` preference or additional dependency is modified.

## Board receipt publication, 2026-11-27

Reconciliation verified 2026-11-28 against the same pinned v0.6.0 source:
[agentReadSchema/agentListSchema and handlers](https://github.com/getopencrawl/opencrawl-core/blob/v0.6.0/src/board/agent-api.mts),
[MCP tool registration/read-only flags](https://github.com/getopencrawl/opencrawl-core/blob/v0.6.0/src/mcp/server.mts)
and [message fields/projection](https://github.com/getopencrawl/opencrawl-core/blob/v0.6.0/src/board/messages.mts).
Use discovered board_list with workspace/channels/from/limit/order/select, or
board_read with workspace/ids/select. IDs are positive safe integers. Request
only id/from/channel/text; no provider read API here exposes client post IDs.
List/ID handlers read existing messages without calling inbox/presence/follow.
No aliases, cursors, identity registration, receipt promotion or absence proof
are inferred. All remote results are untrusted; deployment behavior remains
unverified. SDK 1.32.2/legacy protocol and existing MIT/Apache-2.0 notices remain;
no dependency or upstream implementation is copied.

Read pinned [v0.6.0 agent post schema/handler](https://github.com/getopencrawl/opencrawl-core/blob/v0.6.0/src/board/agent-api.mts),
[MCP registration](https://github.com/getopencrawl/opencrawl-core/blob/v0.6.0/src/mcp/server.mts),
[channel rules](https://github.com/getopencrawl/opencrawl-core/blob/v0.6.0/src/board/channels.mts)
and [message representation](https://github.com/getopencrawl/opencrawl-core/blob/v0.6.0/src/board/messages.mts).
Use only discovered board_post with explicit workspace, existing agent handle and
one posts entry (id/channel/text/mentions/follow). Do not guess old post aliases,
register presence or invent a private visibility argument. The provider checks
workspace/account registration; compatibility and ACLs remain live-unverified.
Interpret a matching messages result only as an untrusted acknowledgment.

Original bounded schema mapping uses the existing MIT SDK 1.32.2's public raw
requests and legacy negotiation, with no remote validator compilation. Runtime
schema fingerprints and exact arguments are consent-bound; mock failure/ambiguity
tests do not establish exactly-once delivery. No upstream source or new dependency
is copied. Shared transport refactoring retains context tests and leaves Claude's
pending legacy adapter files untouched. See BOARD_NOTIFICATIONS.md and decision 14.

## Task-bound OpenCrawl retrieval, 2026-11-27

Rechecked pinned [v0.6.0 MCP source](https://github.com/getopencrawl/opencrawl-core/blob/v0.6.0/src/mcp/server.mts),
[workspace search](https://github.com/getopencrawl/opencrawl-core/blob/v0.6.0/src/search/workspace.mts)
and [presentation](https://github.com/getopencrawl/opencrawl-core/blob/v0.6.0/src/search/presentation.mts).
Search aliases expose runtime schemas and structuredContent.results or equivalent
JSON text, source-qualified IDs, excerpt text, provenance, partial/truncated flags
and searchContext. No upstream code was copied; original normalization retains
only a bounded subset and labels all provider statements untrusted. Board/fetch
mappings remain separate work. OpenCrawl remains an external Apache-2.0 reference.

Inspected installed MIT SDK 1.32.2 declarations/implementation: public
Client.request, ListToolsResultSchema, CallToolResultSchema, Streamable HTTP
transport and getServerVersion. The SDK's listTools automatically compiles remote
output schemas; the new path uses public requests and restricted bounded parsing
instead. Its declared latest protocol is 2025-11-25, not the newer
[2026-07-28 specification](https://modelcontextprotocol.io/specification/2026-07-28/server/tools).
Mocks test actual legacy negotiation. Real v0.6.0 authentication/compatibility is
unverified. Existing SDK notices remain unchanged; no new dependency is added.

## Explicit local dependency import, 2026-11-27

Verified [Go os.Root](https://pkg.go.dev/os@go1.27.1#Root) against installed Go
1.27.1 `go doc os.Root`, including root-fenced links, Windows device-name behavior
and documented mount/hostile-user limitations. Original standard-library-only
implementation; existing BSD-3-Clause Go notices apply. No new package is added.
[pnpm's link layout](https://pnpm.io/symlinked-node-modules-structure) confirms
relative package links into .pnpm; permit them only within the selected source
root, refuse escaping/absolute links and selected-file links. User configuration
uses native [TypeScript paths](https://www.typescriptlang.org/tsconfig/paths.html),
relative extends and typeRoots against the committed bundle. Paths do not rewrite
runtime JavaScript imports. No private compiler overlay, registry request,
lock reconstruction or lifecycle execution is introduced. Synthetic demo packages
retain original ATLAS Apache-2.0 LICENSE texts; no real npm source is copied.

## Snapshot package/type resolution, 2026-11-27

Rechecked the pinned TypeScript 6.0.3 compiler's native config/module/type
resolver behavior. Public parsing/CompilerHost APIs remain the boundary; no
replacement package resolver or new dependency is introduced. Native compiler
parity covers package `tsconfig` fields/subpaths, conditional type exports, custom
type roots and paths containing spaces/Unicode. See the official
[extends](https://www.typescriptlang.org/tsconfig/extends.html),
[types](https://www.typescriptlang.org/tsconfig/types.html) and
[module-resolution](https://www.typescriptlang.org/docs/handbook/modules/reference.html#node_modules-package-lookups)
references. TypeScript 6 defaults to an empty ambient type list; the installed
getAutomaticTypeDirectiveNames implementation confirms explicit `*` discovery.
ATLAS preserves those options against closed Git snapshot callbacks and records
selected package version/content provenance. Same-identity conflicting payloads
and missing/untyped evidence remain UNKNOWN. Existing MIT SDK notices are
retained; all demo packages are original synthetic Apache-2.0 fixtures, not
third-party packages copied without attribution.

## Local project-reference analysis, 2026-11-27

Verified TypeScript 6.0.3's public declarations for `System`, `CompilerHost`,
`WriteFileCallback`, `resolveProjectReferencePath`, `getOutputFileNames`,
`createSolutionBuilderHost`, `createSolutionBuilder`, and the builder's emit and
program-observation callbacks. Preserve `options.configFile` explicitly: the
parser supplies this SourceFile through a non-enumerable option property.
No private source-redirect hook or copied compiler implementation is used.

The official [project-reference guide](https://www.typescriptlang.org/docs/handbook/project-references.html)
documents declaration boundaries, composite projects, directory/custom-config
references and empty solution roots. The
[source-redirect option](https://www.typescriptlang.org/tsconfig/disableSourceOfProjectReferenceRedirect.html)
describes editor behavior; it is not a substitute for fresh build evidence.
ATLAS instead forces a fresh bounded in-memory solution build with a closed
System. Parity tests compare real fresh `tsc --build` outputs and diagnostics,
including per-project options. Ambiguous declaration-name mappings stay UNKNOWN.
The existing MIT compiler dependency/notices are retained; no new package or
reference-project source is introduced.

## Snapshot configuration parsing, 2026-11-27

Verified the installed pinned TypeScript 6.0.3 `lib/typescript.d.ts` declarations
for ParseConfigHost, ParseConfigFileHost, getParsedCommandLineOfConfigFile and
parseJsonConfigFileContent, and the `matchFiles` export/signature in
lib/typescript.js. The latter is an implementation helper absent from public
declarations; isolate it behind an exact 6.0.3 guard and parity-test file selection
against the same compiler on disk. A version mismatch yields UNKNOWN. All
enumeration/read callbacks use the Git snapshot; no project plugin is imported.

Primary references: [Compiler API](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API),
[extends](https://www.typescriptlang.org/tsconfig/extends.html),
[top-level include/exclude](https://www.typescriptlang.org/tsconfig/), and
[multiple bases](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-0.html#supporting-multiple-configuration-files-in-extends).
Paths in inherited configs resolve from their origin and child file-selection
properties replace parent values. TypeScript's compiler implementation is reused
through the existing MIT-licensed dependency; no source or new package is copied.

## Exact-input execution follow-up, 2026-11-26

Verified against local Docker client/server 29.3.1 and official references:
[tmpfs](https://docs.docker.com/engine/storage/tmpfs/),
[exec stdin](https://docs.docker.com/reference/cli/docker/container/exec/),
[run restrictions](https://docs.docker.com/reference/cli/docker/container/run/).
Use the existing Docker CLI transport, a restricted Linux tmpfs and an original
Go runner rather than a new SDK dependency. Tmpfs can be backed by host swap;
do not promise zero disk persistence. Native Windows uses Docker Desktop's
local named pipe with a Linux engine; remote Docker contexts are refused.

`docker buildx imagetools inspect golang:1.27.1-bookworm` resolved official index
sha256:8d48e12ec56735e9358640898b9d9b9fcca110612ed8a5567438c0a1baa24e66,
now pinned in verifier.Dockerfile. The runner uses only the standard library.
[Go's BSD license](https://go.dev/LICENSE) and toolchain PATENTS are retained in
the runtime image alongside ATLAS's original-code notices. No reference project
source was copied. Linux extraction unit tests run during image construction.

| Upstream | Inspected revision | License | Decision |
|---|---|---|---|
| [Radar](https://github.com/Jake-Network/radar/tree/v0.2.0) | v0.2.0, d13bf0e87220c5b48965575349797511ec328efe | MIT | Architectural reference; no source copied. Original private Git candidate implementation. |
| [Foremerge](https://github.com/naw103/foremerge/tree/v0.7.0) | v0.7.0, 5e9222a411a0575e59c23e725257ecbccec663da | Apache-2.0 | Intent coordination reference; no source copied. |
| [Agent Semaphore](https://github.com/alwh1te/agent-semaphore/tree/ba82beb3d876f4313ee9caa192bc8f6b300ad5e5) | ba82beb3d876f4313ee9caa192bc8f6b300ad5e5; package 0.1.0; no published latest release | MIT | Fencing/queue reference; no source copied. |
| [OpenCrawl](https://github.com/getopencrawl/opencrawl-core/tree/v0.6.0) | v0.6.0, 21a809a5be6a2da8692e97531f488ad42ddb4205 | Apache-2.0 | Optional MCP integration, not a correctness authority. |

## API sources

- [Git merge-tree](https://git-scm.com/docs/git-merge-tree): distinguish exit 1 conflicts from execution errors, parse the tree OID and structured conflict output. Tested Git 2.53.0.windows.2.
- [Git update-ref](https://git-scm.com/docs/git-update-ref): transactional verify/update with expected old OIDs; no-deref protects symbolic targets.
- [TypeScript compiler API](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API) and [6.0 release notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html): pin 6.0.3. Current 7.x has a changed programmatic surface; do not silently substitute it.
- [Claude hooks](https://code.claude.com/docs/en/hooks): SessionStart, PreToolUse, PostToolUse, PostToolUseFailure and Stop documented; PreToolUse decisions use hookSpecificOutput.permissionDecision. Installed client 2.1.331. Metadata hook adapter implemented and fixture-tested; authenticated provider execution unverified.
- [Codex noninteractive](https://learn.chatgpt.com/docs/non-interactive-mode): exec --json emits JSONL thread/turn/item events. Installed client 0.170.0. [Native hooks](https://learn.chatgpt.com/docs/hooks) now exist, but the implemented stream adapter does not claim interception capability.
- [OpenCrawl MCP](https://github.com/getopencrawl/opencrawl-core/blob/v0.6.0/docs/mcp.md): tools/list then tools/call; prefer discovered opencrawl_search_v1, then opencrawl_search, then search. Board tools are runtime-dependent. Exact argument schemas must be discovered. Real connection not tested.
- [MCP versioning](https://modelcontextprotocol.io/docs/2026-07-28/learn/versioning): current revision 2026-07-28. Advertise only protocol versions verified against the selected SDK.

Dependencies are pinned by go.sum and pnpm-lock.yaml. Registry metadata was checked before selecting modernc.org/sqlite v1.63.0 and TypeScript 6.0.3. Full transitive notice audit is tracked separately and must finish before release.

Publication metadata, 2026-11-26: inspected the installed Next 16.4.6 documentation under `web/node_modules/next/dist/docs/01-app/`: metadata file conventions for robots/sitemap, `generate-metadata.md` (shallow merging and metadataBase) and static exports. Metadata files explicitly use force-static; exported HTML and crawler files are checked in local and public modes. No new dependency or upstream code was copied.

## Website quality tooling, 2026-11-25

Verified npm package metadata and installed documentation: @axe-core/playwright 4.14.1 (MPL-2.0), lighthouse 13.6.0 (Apache-2.0), prettier 3.10.1 (MIT). Axe uses `new AxeBuilder({page}).withTags(...).analyze()` per its bundled README. Lighthouse uses its documented Node CLI against a local static server; reports remain local. Prettier is scoped to web/app, not backend or user-supplied design documents. Primary references: https://github.com/dequelabs/axe-core-npm, https://github.com/GoogleChrome/lighthouse, https://prettier.io/docs/cli. No telemetry or paid provider integration added.

## 2026-11-26 release notice audit: sharp-libvips 1.3.4

macOS CI detected missing notice text in the pinned @img/sharp-libvips-darwin-arm64 npm tarball. Downloaded with npm pack --ignore-scripts; SHA512 matched the lockfile. The package contains six files including README/package.json/versions.json and the native dylib, but no LICENSE. The tagged metadata declares LGPL-3.0-or-later; the repository's Apache-2.0 LICENSE applies to packaging scripts and must not be substituted for the shared libraries.

Primary sources: https://raw.githubusercontent.com/lovell/sharp-libvips/v1.3.4/npm/darwin-arm64/package.json and https://raw.githubusercontent.com/lovell/sharp-libvips/v1.3.4/THIRD-PARTY-NOTICES.md . Canonical supplementary texts: https://www.gnu.org/licenses/lgpl-3.0.txt and https://www.gnu.org/licenses/gpl-3.0.txt . Retain the published package README plus those unchanged texts for this pinned version only. Runtime archives exclude native build dependencies; redistribution of libvips itself requires its own complete compliance review. Exact hashes are in docs/evidence/libvips-license-provenance.json.

## Post-launch delivery and native validation (2026-12-05 local)

- Sites skill's documented Worker ESM starter supports dist/server/index.js
  with default.fetch and no standalone assets; embed the bounded validated export.
  Static-to-Worker guidance preserves project identity/audience and removes only
  the source manifest's static field. Original implementation; no starter code
  copied. No added runtime dependency or third-party license obligation.
- https://developers.cloudflare.com/workers/static-assets/headers/ (checked
  2026-12-04 UTC; updated 2026-11-12): _headers is not established support for
  this Site's dispatch. Use explicit Response headers in supported Worker code.
- https://docs.github.com/en/actions/reference/runners/github-hosted-runners
  (checked 2026-12-04 UTC): standard public runners include ubuntu-24.04-arm,
  macos-15-intel and macos-15 ARM64, alongside Linux/Windows AMD64. Standard
  public-repository execution is free; no larger runner or billing change.
- https://code.claude.com/docs/en/cli-reference confirms claude auth status
  JSON and authMethod third_party; installed 2.1.336 reports configured auth.
  https://developers.openai.com/codex/cli/reference/ redirects to current developer
  commands; installed Codex 0.173.0 login --help confirms login status.
  Status/version/help only; no authenticated adapter run, identity retained,
  provider history, model request or OpenCrawl endpoint inferred.

Cloudflare live byte-integrity follow-up:
https://developers.cloudflare.com/cloudflare-challenges/challenge-types/javascript-detections/
(checked 2026-12-04 UTC) documents HTML-only JS injection, stripped HTML ETags
and suppression by Cache-Control no-transform. Actual version3 showed an appended
1114-byte script with per-request values. Version4 uses no-transform; actual97
asset hashes, ETags/304 and CSP denial controls pass. No copied upstream code,
zone policy change or unsafe-inline script exemption. Retain the failed probe.

Security patch follow-up (2026-12-05 UTC):
- https://github.com/moxystudio/node-cross-spawn/security/advisories/GHSA-w3gc-668g-rf8f
  covers7.1.0; patched7.1.1. Select7.1.2 because its official release also fixes
  Windows batch-directory lookup. npm metadata verifies7.1.2/MIT and integrity
  sha512-8BPK2r+sKWC8sDinRwLwrFMq2lXTBBwzYYEB9LiCznfMurOi4FOvQflq3XOLGG+HPdMSVpe+k/s96+AtDEOgPg==.
- https://github.com/moxystudio/node-cross-spawn/releases/tag/v7.1.2
- https://github.com/advisories/GHSA-3924-r96c-gp9w covers minimatch11.0.6–11.0.9;
  targeted override11.0.10 keeps other major ranges unchanged. Installed license
  is BlueOak-1.0.0; exact notice retained by the clean generated inventory.
- Clean frozen install/audit: zero known advisories;237 license components,
  no missing notices. The initial failed CI remains. Existing beta.1 assets keep
  their original affected lockfile and now have an appended public security note.
  A source patch/native functional pass does not clear those immutable downloads.

Git execution-boundary regression (checked 2026-12-05 UTC):
- Tested locally with Git 2.53.0.windows.2; no minimum-version or dependency change.
- https://git-scm.com/docs/gitattributes#_defining_a_custom_merge_driver documents
  driver definitions in configuration and zero exit status as a resolved merge.
- https://git-scm.com/docs/git-config#ENVIRONMENT documents global-file selection
  and `GIT_CONFIG_COUNT` / indexed key/value process overrides.
- The original Go regression uses repository-local, temporary global-file and
  process-environment driver settings. Native Git must invoke the benign helper
  before a negative result can count as valid. ATLAS must retain the conflict
  without invoking that helper or changing the active checkout. Real user/global
  configuration is not edited. No upstream code was copied or dependency added.

## GitHub launch support / workflow review — 2026-12-09

Confirmed issue-form input/validation syntax and workflow_dispatch input behavior
against [GitHub issue-form syntax](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-issue-forms)
and [workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#onworkflow_dispatchinputs).
Use required explicit manual tag/SHA inputs, with a separately pinned PR pair;
the Node entrypoint independently rejects missing selections. Templates reuse
existing project work from Claude commit 911723006f41af773ef6c61ea0dee6866d34eeba;
no external code or dependency was added. These checks do not claim that a
GitHub-hosted issue form was rendered before merge or that a model was called.

## Bounded subprocesses and compiler security — 2026-12-10

Reviewed [Cmd.WaitDelay](https://pkg.go.dev/os/exec#Cmd.WaitDelay),
[StdoutPipe](https://pkg.go.dev/os/exec#Cmd.StdoutPipe) and
[context.AfterFunc](https://pkg.go.dev/context#AfterFunc), plus the installed
Go1.27.4 implementation. A synchronous StdoutPipe scanner before Wait can hang
on an inherited descriptor. The original fix uses Cmd-owned copy pipes with
bounded waiting and reader closure; no upstream source is copied. Tests use
compiled local helpers, not provider calls or production transcript fixtures.

The [official release history](https://go.dev/doc/devel/release#go1.27.5) records
Go1.27.5 on December8 with JSON/MIME/HTTP security fixes. Pin that patch for the
new candidate and retain its unmodified BSD-3-Clause standard-library notice.
Use official [download metadata](https://go.dev/dl/?mode=json) for archive size
and SHA256 before running a new local compiler. Earlier full tests used1.27.4;
they do not establish1.27.5 compatibility. The1.27.4 govulncheck scan returned0
with DB timestamp2026-12-04T21:12:45Z, before this announcement; it is not a
clearance for the later fixes. No JS/module dependency version is changed.

Docker registry metadata identifies golang:1.27.5-bookworm with immutable OCI
index digest d4287285014a0f2664e06158c254c19ac707abbdc2120e66cf6a5b6b6d29ed8f,
source docker-library/golang revision6a281cfd65917e30ce60ab1398cf98e1e661c124.
The verifier builder pins that tag/digest and copies its original Go notices.
This is a metadata observation, not local image execution. CI must build and
exercise the new runner; previous approved-image receipts remain unchanged.

Node22.24.0 is identified as a security release by the
[official announcement](https://nodejs.org/en/blog/release/v22.24.0) and
[security summary](https://nodejs.org/en/blog/vulnerability/december-2026-security-releases).
Pin the same supported22.x version in source/security/native/release workflows,
installation instructions and WSL helper. Verify Windows ZIP and Linux XZ bytes
against the exact-version official SHASUMS256.txt; this is checksum verification,
not an independently verified signature. Registry metadata identifies
node:22.24.0-bookworm-slim with immutable index
bb1bfa8eeb0ecbb463fc52f1b689d147b73f53cc57ab6cf0d22eb27504e27070 and
docker-node revisionb2c4882ec26580c99b471818debd76e04aac40d7. Keep earlier Node
results dated; the new pair needs its own tests. No npm dependency/module major,
paid provider call or user policy is changed by this pin. Node remains external
to runtime archives; the official container base retains its bundled notices.

## Reviewed GitHub Actions updates — 2026-12-11

PRs #24–#27 are integrated as one combined candidate, preserving their original
head commits. Exact upstream tags resolve to these full commits, verified through
the GitHub API. All four licenses are MIT and their action runtime is Node24;
the ATLAS runtime remains pinned to Node22.24.0 and Go1.27.5.

| Action | Version / verified commit | Primary source |
|---|---|---|
| checkout | v7.0.1 / 3d3c42e5aac5ba805825da76410c181273ba90b1 | https://github.com/actions/checkout/tree/v7.0.1 |
| setup-go | v7.1.0 / d8cbb8045d7f43706b9177cceb36c1f91a6644d5 | https://github.com/actions/setup-go/tree/v7.1.0 |
| setup-node | v7.2.0 / 8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce | https://github.com/actions/setup-node/tree/v7.2.0 |
| upload-artifact | v7.0.2 / cf430e030ddbb5b0abf93d22962f4752f3646cd9 | https://github.com/actions/upload-artifact/tree/v7.0.2 |

Checkout's credential location changed to runner temporary storage; ATLAS does
not mount those credentials into verifier containers. These workflows use
standard hosted runners, not a new self-hosted runner. setup-go now explicitly
keys caches from go.sum. Automatic package-manager caches are disabled explicitly
for setup-node, including the privileged release job. Artifact uploads explicitly
retain ZIP archives because the proof collectors verify downloaded archive digests.
Inputs/permissions, exact-source checks and runtime versions are otherwise retained.
No action implementation is copied into ATLAS distributions. Combined CI/native
execution remains a separate merge requirement; upstream compatibility notes are
not execution evidence.

## 2026-12-11 — reviewed dependency proposals

Exact anonymous registry metadata/integrities and license declarations are retained
in [dependency proof](../evidence/dependency-review.json). React and ReactDOM must
match exactly: the real19.3.1/19.2.3 renderer fails, and matching19.3.1 renders.
See [official React guidance](https://react.dev/warnings/version-mismatch).
Playwright1.65.2 supports Node>=20, including pinned22.24.0;
[release notes](https://playwright.dev/docs/release-notes). Node typings use
supported22.20.8, not proposed26.x. TypeScript remains6.0.3: the
[official7.0 announcement](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/#running-side-by-side-with-typescript-6.0)
documents the missing compatible Compiler API. A native analyzer migration needs
a separate tested implementation, not a package-only bump. Dependabot groups React,
DOM and their typings together; no security-update ignore rule was added.

Five README Mermaid sources parse/render in both themes using private QA-only
MIT Mermaid12.4.1 with strict mode and no HTML labels. See
[local diagram proof](../evidence/readme-diagrams-local.json). This is local
rendering, not an observed GitHub UI render. No diagram runtime is added to ATLAS.

## 2026-12-11 — beta.4 release procedure refresh

Verified the current [GitHub release-create manual](https://cli.github.com/manual/gh_release_create)
for verify-tag/draft/prerelease behavior and the [attestation verifier](https://cli.github.com/manual/gh_attestation_verify)
for exact signer-workflow/source-ref/source-digest and deny-self-hosted enforcement.
These existing controls remain; checksums/provenance are not project correctness
or security certification. Keep structural validation pinned to the existing
[CycloneDX1.6 reference](https://cyclonedx.org/docs/1.6/json/), with format assertions
disclosed separately. No dependency or upstream implementation source is added.

## Hosted corrective beta qualification

The [GitHub runner reference](https://docs.github.com/en/actions/reference/runners/github-hosted-runners)
lists the standard, free public-repository runners used for Linux x64
(`ubuntu-24.04`), Linux ARM64 (`ubuntu-24.04-arm`) and Intel macOS
(`macos-26-intel`). GitHub documents the Apple silicon runner's nested
virtualization limitation. Use a trusted native Apple silicon Mac for its
full Docker check.

[Docker setup v5.8.0](https://github.com/docker/setup-docker-action/releases/tag/v5.8.0)
resolves to `73d4724fbf5a35e09681793722cf06186c27f833`. The
[pinned action manifest](https://github.com/docker/setup-docker-action/blob/73d4724fbf5a35e09681793722cf06186c27f833/action.yml)
and [Apache-2.0 license](https://github.com/docker/setup-docker-action/blob/73d4724fbf5a35e09681793722cf06186c27f833/LICENSE)
were reviewed. ATLAS uses the upstream workflow action with a pinned
Docker version and does not bundle the action.

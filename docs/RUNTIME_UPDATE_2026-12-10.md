# Runtime hardening and beta.3 candidate

The next candidate fixes two failures reproduced entirely offline:

- A Codex subprocess could leave ATLAS waiting on stdout inherited by a
  descendant, including after cancellation or malformed JSON. Go-owned copy
  pipes, bounded waiting and explicit reader closure now turn these cases into
  failed sessions. A local fake-process fixture keeps the descendant's pipes
  open until after the assertion, so the test cannot pass merely because the
  helper happened to exit. No provider is invoked.
- Release builds supplied a linker version that the CLI did not declare or
  read. Both `version` and `--version` therefore printed the development version.
  The CLI now reads the linked value. A compiled-binary regression and extracted
  native-package assertions check both spellings outside a Git repository.

The first complete local run used Go 1.27.4 and the explicitly named
`0.1.0-runtime-fixture` archive. It passed race checks, vet, the Node suite,
static/browser checks, five cross-builds and native Windows extraction. It is
development evidence with dirty-source provenance, not a beta.3 release.
Four container tests were explicitly skipped without a selected image; source
CI must provide the real approved-image execution evidence separately.

The candidate pins Go 1.27.5 in the module and both build/security workflows.
The [official release history](https://go.dev/doc/devel/release#go1.27.5)
records December 8 fixes in JSON, MIME and HTTP packages. A passing scanner whose
database predates that announcement is not evidence that those fixes are
unnecessary. Toolchain download verification and new-toolchain test results
must be recorded separately from the earlier Go 1.27.4 run.

The supported Node runtime and source/native/release workflows also pin22.24.0,
following its [official security release](https://nodejs.org/en/blog/release/v22.24.0).
The verifier pins the corresponding immutable official image. Runtime archives
do not include Node itself; the installation guides and WSL helper select the
new version. Earlier Node22.23.5 results remain separately labeled evidence.

The final local pair passes race checks (16 packages/205 pass records, four
explicit no-image skips), vet,139 Node tests, static build, web12/a11y9 and all
five cross-builds. Windows extraction passes15 logical checks and both version
spellings. Nonroot WSL2 runs the actual development Linux archive with seven
static checks and both version assertions. Frozen audit reports zero advisories;
237 local notice components have no missing notice. Exact commands, source and
log hashes, official tool downloads, image pins and native archive identities:
[final local proof](evidence/runtime-hardening-local.json). Original failing
cases and earlier-version results remain [separate](evidence/runtime-initial-local.json).
This is development evidence; source CI must still execute the new verifier.

The stream fix bounds ATLAS's I/O and reaps its controlled process. It does not
prove termination of detached descendants, remote cancellation or refunded quota.
Authenticated Claude/Codex execution and a real OpenCrawl endpoint remain
UNVERIFIED; no model credits, session uploads or board writes are used by these
regressions.

## Remaining publication gates

1. Local final-pair validation is complete with explicit skips and retained
   failures/hashes. Validate the final committed head through source CI.
2. Integrate only through current-head protected CI and a normal expected-head
   PR merge. Preserve the original and Claude worktrees.
3. From a clean checkout of the tested protected master, create a new annotated
   beta.3 tag only after source/tag/version preconditions pass. The tag workflow
   must pass its source/platform/security checks and publisher.
4. Verify all eight actual anonymous assets, exact-source attestations and the
   actual SBOM. Execute all five actual published native archives, including the
   new version-output assertions. Local or beta.2 proofs do not satisfy this gate.
5. Only then update the existing public Site with the released static payload,
   preserving its identity, design and controls, and repeat hosted byte/header
   and browser checks. Until then Site version 5 continues to serve beta.2.

Beta.1 and beta.2 tags/assets/provenance remain immutable. Declaring beta.3 in
source or passing a development package test does not publish it. Optional real
provider trials still need the unanswered quota authorization; OpenCrawl still
needs a supplied endpoint. These do not prevent offline use of the core.

# Runtime hardening in published beta.3

Beta.3 fixes two failures reproduced entirely offline:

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

The released source pins Go 1.27.5 in the module and both build/security workflows.
The [official release history](https://go.dev/doc/devel/release#go1.27.5)
records December 8 fixes in JSON, MIME and HTTP packages. A passing scanner whose
database predates that announcement is not evidence that those fixes are
unnecessary. Toolchain download verification and new-toolchain test results
must be recorded separately from the earlier Go 1.27.4 run.

The supported Node runtime and source/native/release workflows also pin22.24.0,
following its [official security release](https://nodejs.org/en/blog/release/v22.24.0).
The verifier pins the corresponding immutable official image. Runtime archives
do not include Node itself; the installation guides and WSL helper select the
new version. Earlier Node 22.23.5 results remain separately labeled evidence.

The final local pair passes race checks (16 packages/205 pass records, four
explicit no-image skips), vet, 139 Node tests, static build, web 12/a11y 9 and all
five cross-builds. Windows extraction passes 15 logical checks and both version
spellings. Nonroot WSL2 runs the actual development Linux archive with seven
static checks and both version assertions. Frozen audit reports zero advisories;
237 local notice components have no missing notice. Exact commands, source and
log hashes, official tool downloads, image pins and native archive identities:
[final local proof](evidence/runtime-hardening-local.json). Original failing
cases and earlier-version results remain [separate](evidence/runtime-initial-local.json).
This is development evidence. Released-source Linux CI subsequently executed
the new verifier and full Docker/browser suites; see the completed gates below.

The stream fix bounds ATLAS's I/O and reaps its controlled process. It does not
prove termination of detached descendants, remote cancellation or refunded quota.
Authenticated Claude/Codex execution and a real OpenCrawl endpoint remain
UNVERIFIED; no model credits, session uploads or board writes are used by these
regressions.

## Completed publication gates — 2026-12-11

1. PR #42 passed all nine relevant checks and merged normally at 83f4d80 with the
   exact tested tree; post-merge 48633195486 passes all four required jobs.
2. Fresh anonymous exact-master clone passes clean builds and native Windows
   extraction. New annotated beta.3 tag 426bb1e7 resolves to that exact source.
3. Tag workflow 48635198699 passes all source/platform/security checks and publisher.
   Release 477290732 published 2026-12-10T20:37:56Z. Eight actual anonymous files,
   checksums and exact-source/workflow attestations pass. Actual238-component SBOM
   passes structural CycloneDX 1.6 validation; format annotations are not asserted.
4. Native run 48642936020 passes all five actual archives, 15 logical checks/
   14 commands each, both versions included. Original artifact digests/source/
   script/timing verified; this is static/mock execution, not live providers.
5. Existing Site version 6 deployed from 0afa6f7f. Actual97 byte hashes/five headers,
   HTTP controls, 12 routes/themes/mobile/downloads/dashboard token isolation and
   enforced CSP denial all pass, with zero normal page errors or API requests.

[Release](evidence/beta3-release-verification.json), [release CI](evidence/beta3-release-ci-final.json),
[native](evidence/beta3-native-published-five.json), [deployment](evidence/beta3-site-deployment.json),
[hosted](evidence/beta3-hosted-smoke.json), [integrity](evidence/beta3-hosted-integrity.json).

Beta.1/beta.2 tags/assets/provenance remain unchanged. The native-pin/current-docs
promotion requires its own passing PR checks and normal integration, without a
new runtime tag or Site deployment. Optional live provider trials still await
quota authorization; real OpenCrawl needs a supplied endpoint. Offline core use
does not require them. No productivity or production certification is implied.

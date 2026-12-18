# Third-party notices

## Foundation lint tools

ESLint 10.16.0 and @eslint/js 10.0.1 are MIT-licensed development tools. The
dependency inventory retains their bundled notices. Three pinned transitive
packages omit a standalone notice in the npm archive.

- @humanfs/types 0.15.0 uses the Apache-2.0 license from the matching
  [HumanFS source revision](https://github.com/humanwhocodes/humanfs/blob/85069f193cbacc371c3beb649ce746f8c5a493be/packages/core/LICENSE).
- imurmurhash 0.1.4 carries its complete MIT terms in the installed README.
  The inventory retains the original notice text and both authors' credit.
- natural-compare 1.4.0 retains the MIT terms named in its installed README
  and its version-specific author notice. The downloaded terms match the
  [author's upstream LICENSE](https://github.com/litejs/natural-compare-lite/blob/main/LICENSE).

[Golangci-lint 2.16.0](https://github.com/golangci/golangci-lint/releases/tag/v2.16.0)
is a separate build-time tool. CI verifies its upstream Linux archive
checksum before running it. ATLAS distribution archives contain no linter
binary. For its terms, see the [pinned upstream license](https://github.com/golangci/golangci-lint/blob/v2.16.0/LICENSE).

## Homepage typeface

The homepage self-hosts the unmodified Geist Sans variable WOFF2 distributed
in the [geist 1.4.2 package](https://www.npmjs.com/package/geist/v/1.4.2).
Geist is made by Vercel and Basement Studio under the SIL Open Font License
1.1. Its original copyright and complete license are retained with the file in
[web/public/fonts/geist-OFL.txt](web/public/fonts/geist-OFL.txt), served at
[/fonts/geist-OFL.txt](/fonts/geist-OFL.txt). No browser fetch to a font
provider is required.

## Reviewed development dependencies (2026-12-11, unreleased source)

React and ReactDOM 19.3.1, Scheduler 0.28.0, @types/react 19.3.3 and
@types/node 22.20.8 retain their upstream MIT notices in docs/licenses.
Playwright, playwright-core and @playwright/test 1.65.2 retain their Apache-2.0
LICENSE and NOTICE files there. Registry integrity/license metadata was checked
against the exact pinned packages; no upstream product code was rebranded.
TypeScript remains 6.0.3; the TypeScript7 CLI lacks the Compiler API used here.
Node22 typings match the supported runtime. Old dated notices remain retained.

Public-beta security preparation (2026-12-04): the existing MIT-licensed
cross-spawn transitive dependency is pinned to 7.1.0. Its unchanged license is
retained in docs/licenses and the regenerated inventory. No upstream source was
copied or rebranded. The MCP SDK remains pinned to 1.32.2.

The static website serves third-party-notices.txt from retained notices and
unchanged license/NOTICE files in Next.js dist/compiled. Bundled components are
attributed to their Next.js container version when individual versions are absent.
This broad bundle includes build/test components; it does not claim every listed
component runs in the browser.

The beta.3 candidate uses Go 1.27.5; its unchanged BSD-3-Clause LICENSE/PATENTS
are copied from the selected SDK and included in archives. Node 22.24.0 is the
documented runtime and pinned official verifier base. Runtime archives do not
redistribute Node itself. Earlier versions below describe historical artifacts.

The subprocess/version regressions and fixes are original ATLAS code using the
Go standard library. No provider SDK, upstream implementation or dependency is
copied. Keep earlier Go notice files for historical inventory references; the
selected compiler's exact notices are regenerated for new archives.

The bounded policy reader is original ATLAS implementation using the existing
Go standard library. Public Root/file APIs were inspected, not copied. No new
dependency or upstream implementation source was added; existing notices remain.

Benchmark v2 and its synthetic fixtures are original ATLAS implementation using
the existing pinned TypeScript 6.0.3 (Apache-2.0) and native Git CLI. No dependency
or upstream implementation was added/copied; existing license texts remain.

Read-only board reconciliation is original ATLAS implementation using the same
pinned SDK 1.32.2 (MIT); no dependency or copied component is added. OpenCrawl
v0.6.0 read schemas are external Apache-2.0 compatibility references. Existing
licenses/notices remain required and retained; discovery is not a license audit.

Board notification consent and the shared bounded transport use the existing
MIT-licensed MCP SDK 1.32.2. All new workflow/state/test code is original ATLAS;
no OpenCrawl implementation source is copied, and no dependency is added. The
pinned Apache-2.0 OpenCrawl API is an external compatibility reference.

Task-context retrieval uses the existing MIT-licensed MCP SDK 1.32.2. The adapter,
SQLite projection, CLI workflow and offline fixtures are original ATLAS code;
no OpenCrawl source was copied and no new dependency is added. OpenCrawl v0.6.0
is an external Apache-2.0 API reference, not a bundled/rebranded engine.

Dependency importer follow-up: original Go standard-library implementation, no
new dependency or copied upstream code. Its demo packages are original synthetic
Apache-2.0 ATLAS fixtures with retained LICENSE texts. User-imported bundles must
preserve their own package licenses/notices and require redistribution review;
the command does not certify compliance or registry identity.

ATLAS original source is Apache-2.0. Radar, Foremerge and Agent Semaphore were researched as references; none of their implementation source is included.

TypeScript 6.0.3 is distributed by Microsoft under Apache-2.0. Its package LICENSE.txt, ThirdPartyNoticeText.txt and copyright headers are retained in installed dependencies and the verifier image.

The Go binary includes modernc.org/sqlite and its transitive dependencies, pinned in go.mod/go.sum. The [notice inventory](docs/licenses/README.md) preserves unchanged notices for the installed Go toolchain, Go modules and JavaScript packages, including development/build dependencies. Next subpackages and client-only inherit their identified upstream MIT notices. Regenerate with `node scripts/licenses.mjs`. Other platforms can install different optional dependencies and need separate inventories before distribution; this is not a complete multi-platform release audit.

The verifier image uses the official Node image pinned by digest. Node and Debian component notices remain in that image. Git and Docker are external prerequisites, not vendored ATLAS code.

See docs/research/upstreams.md for exact reference versions and source links.

## Website QA development tools (2026-11-25)

Added pinned @axe-core/playwright 4.14.1 (MPL-2.0), Lighthouse 13.6.0 (Apache-2.0), and Prettier 3.10.1 (MIT). These are development/test tools; no upstream product code was rebranded. Their installed license and notice files, including transitive dependencies, are retained under docs/licenses.

Packages omitting notices in their published archive use the following upstream copies:
- @oxc-parser platform bindings: the matching oxc-parser 0.152.0 package MIT license.
- puppeteer-core and @puppeteer/browsers: https://github.com/puppeteer/puppeteer/blob/puppeteer-v25.18.1/LICENSE (Apache-2.0), preserved as puppeteer-LICENSE.
- speedline-core 1.4.3: https://github.com/paulirish/speedline/blob/1ad15e067d906d04aa35481c2a40e10db01aca58/license (MIT), preserved as speedline-LICENSE.

## Go runtime in development archives (2026-11-26)

The exact-input verifier also builds an original ATLAS Go runner using the
official golang:1.27.1-bookworm image, pinned to manifest digest
sha256:8d48e12ec56735e9358640898b9d9b9fcca110612ed8a5567438c0a1baa24e66.
The runtime image retains Go LICENSE/PATENTS under /opt/atlas/notices/go and
ATLAS LICENSE/THIRD_PARTY_NOTICES under /opt/atlas/notices/atlas. Build-stage OS
components are not copied into the final image. Node/Debian and TypeScript
retain their existing notices. No Radar/Foremerge/Semaphore code was copied.

The Go 1.27.1 standard library/runtime is distributed under its BSD-3-Clause license and patent grant. Unchanged LICENSE and PATENTS files are copied from the selected installed Go SDK into docs/licenses/go-standard-library-1.27.1-LICENSE and docs/licenses/go-standard-library-1.27.1-PATENTS and included in development archives. Regenerate the inventory with the exact build toolchain on each host; scripts/licenses.mjs fails if a dependency has no retained notice. ZIP/tar.gz creation uses the Go standard library, with no additional archive dependency.

## Pinned libvips build dependency notices (2026-11-26)

The published @img/sharp-libvips-darwin-arm64 1.3.4 archive omits license text and declares LGPL-3.0-or-later. Its SHA512 integrity matches pnpm-lock.yaml. We retain the unchanged published README, the v1.3.4 upstream THIRD-PARTY-NOTICES.md, and canonical GNU LGPLv3/GPLv3 texts. This is a version-specific supplement, not a general missing-license exemption; other missing notices still fail the audit. Native Sharp/libvips binaries and node_modules are excluded from ATLAS runtime archives. This does not waive obligations if those native libraries are redistributed separately. See [the v1.3.4 provenance](docs/evidence/libvips-license-provenance.json) for source and file hashes.

Sharp 0.35.6 brings the v1.3.5 libvips packages. The ten locked Darwin and Linux archives were checked against their published SHA-512 integrity and upstream manifests. They declare LGPL-3.0-or-later. The license audit preserves each published README and the exact v1.3.5 notice table with the same GNU license texts when the package omits its license. See [the v1.3.5 provenance](docs/evidence/libvips-1.3.5-license-provenance.json).

### GitHub Actions workflow references (reviewed 2026-12-11)

CI invokes actions/checkout v7.0.1, actions/setup-go v7.1.0,
actions/setup-node v7.2.0 and actions/upload-artifact v7.0.2 at immutable full
commit pins recorded in docs/research/upstreams.md. Each is MIT licensed,
copyright GitHub, Inc. and contributors. Their LICENSE files were checked at
those exact commits. These remote workflow actions are not included in runtime
archives or the website; ATLAS does not claim authorship of their implementations.

The beta qualification workflow also invokes Docker's setup-docker-action
v5.8.0 at commit 73d4724fbf5a35e09681793722cf06186c27f833. The
[upstream Apache-2.0 license](https://github.com/docker/setup-docker-action/blob/73d4724fbf5a35e09681793722cf06186c27f833/LICENSE)
applies to that action. The workflow invokes it remotely for Intel macOS
qualification. The action's code is outside the distributed ATLAS packages.

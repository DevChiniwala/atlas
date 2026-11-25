# Third-party notices

ATLAS original source is Apache-2.0. Radar, Foremerge and Agent Semaphore were researched as references; none of their implementation source is included.

TypeScript 6.0.3 is distributed by Microsoft under Apache-2.0. Its package LICENSE.txt, ThirdPartyNoticeText.txt and copyright headers are retained in installed dependencies and the verifier image.

The Go binary includes modernc.org/sqlite and its transitive dependencies, pinned in go.mod/go.sum. The [notice inventory](docs/licenses/README.md) preserves unchanged notices for 132 installed Go and JavaScript packages, including development/build dependencies. Next subpackages and client-only inherit their identified upstream MIT notices. Regenerate with `node scripts/licenses.mjs`. Other platforms can install different optional dependencies and need separate inventories before distribution; this is not a complete multi-platform release audit.

The verifier image uses the official Node image pinned by digest. Node and Debian component notices remain in that image. Git and Docker are external prerequisites, not vendored ATLAS code.

See docs/research/upstreams.md for exact reference versions and source links.

## Website QA development tools (2026-11-25)

Added pinned @axe-core/playwright 4.14.1 (MPL-2.0), Lighthouse 13.6.0 (Apache-2.0), and Prettier 3.10.1 (MIT). These are development/test tools; no upstream product code was rebranded. Their installed license and notice files, including transitive dependencies, are retained under docs/licenses.

Packages omitting notices in their published archive use the following upstream copies:
- @oxc-parser platform bindings: the matching oxc-parser 0.152.0 package MIT license.
- puppeteer-core and @puppeteer/browsers: https://github.com/puppeteer/puppeteer/blob/puppeteer-v25.18.1/LICENSE (Apache-2.0), preserved as puppeteer-LICENSE.
- speedline-core 1.4.3: https://github.com/paulirish/speedline/blob/1ad15e067d906d04aa35481c2a40e10db01aca58/license (MIT), preserved as speedline-LICENSE.

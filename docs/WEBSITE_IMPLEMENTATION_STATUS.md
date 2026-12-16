# Website implementation status

## Local dashboard on 2026-12-16

The [source dashboard](LOCAL_DASHBOARD.md) includes a responsive receipt
browser, a diagram of the two commits and candidate, direct historical
lookup, and claim details. The workspace preserves the section on refresh
and keeps sample links offline. The [local checks](evidence/dashboard-local.json)
include real loopback preflight, an empty ledger, long input names,
escaped HTML, copy denial, mobile focus and the failed-receipt path.
[Final layout checks](evidence/dashboard-path-local.json) cover the exact
repository folder in local settings and the shortened mobile header.
The [approved CI mode](WEBSITE_DEPLOYMENT.md#local-verification-fixture)
additionally requires a fresh stored PASS and cancellation of a second job.
Site 8 remains on the earlier static build.

## Source review on 2026-12-14

The [footer regression](evidence/footer-local.json) failed on the old layout
at 320px. Documentation was only 12 CSS pixels tall. All three footer links
now measure at least 44 by 44 CSS pixels in both themes from 320px to
3840px, including checks at 600px and 601px. The 47 website checks
passed. Separate pointer and keyboard checks covered 14 layouts.

Lighthouse 13.6.0 flagged target size in the earlier mobile build. The
check passed after the change in both local exports. The default build
intentionally disables indexing. The publication preview used
`https://atlas.example.invalid` and passed the indexing check. These are
single local observations per preset. They do not measure the hosted site
or establish full accessibility compliance.

[PR #54](evidence/pr54-ci-verified.json) merged at `fda2b1f`. The reconnect
regression passed on Linux, with 35 dashboard checks in each of three engines.
The next [source checks](evidence/policy-local.json) cover a setup guide linked
from the unapproved verification form and policy settings. The API is unchanged.
These updates do not change the live Site 8 export.

## Source changes on 2026-12-13

The [local regression record](evidence/quality-ui-local.json) covers branch
handoff, one-use approval, job recovery, changed policy and commit warnings,
durable receipt navigation, filters and responsive graph paging. The API
contract is unchanged. See [remaining risks](QUALITY_PLAN.md).

## Source changes on 2026-12-12

[PR #50](evidence/pr50-ci-verified.json) integrated the homepage and README.
PR #51 merged as `0195731` after the [tested merge](evidence/pr51-ci-verified.json)
and protected master produced the same tree. [Local checks](evidence/pr51-local.json) cover the simulated Product Lab,
local and sample session separation, six visible mobile sections, both themes
and the optional [waitlist](WEBSITE_WAITLIST.md). Its default build has no
signup route. The default browser script targets the new Product Lab.
Use the [versioned checks](WEBSITE_DEPLOYMENT.md) for Site 8.

## Published site

[Public Site 8](https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site) serves the terminal simulation
and fixture dashboard. The deployment succeeded on 2026-12-11 at 17:36 UTC
from Site source `b75064f4d84d1ee62b6f2c82cac808b5842a6986`. Website
source `c338a1b` links to the published beta.4 packages from `619f3e4`.
The Product Lab and newer local dashboard in this checkout are unpublished.

On 2026-12-13 we verified all 100 asset hashes, five headers, conditional
requests, redirects, read-only behavior and CSP enforcement. The browser
checks covered 12 public routes, both themes at widths from 320 to 3840px,
mobile navigation, five download links and all six dashboard sections.
The fixture cleared synthetic credentials and made zero API requests.
[Browser record](evidence/site8-hosted.json) · [Build](evidence/site8-build.json) ·
[Hosted integrity](evidence/site8-integrity.json).

### Previous deployment

On 2026-12-11 Site version 7 was live at
https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site, from separate source
216d4a33b80430aa76890f721021e4f6f686c316, deployed 2026-12-11T16:07:24.528003+00:00.
It links published beta.4/source 619f3e4. Actual hosted QA passes 97 byte hashes,
five headers, 12 routes, both themes 320–3840px, mobile navigation, five downloads
and six fixture tabs; zero normal CSP/page errors/API requests, injected inline
script blocked. [Deployment](evidence/beta4-site-deployment.json),
[browser](evidence/beta4-hosted-smoke.json), [integrity](evidence/beta4-hosted-integrity.json).
Existing Site identity/audience/locked V2 design/builder remain unchanged; only
validated static output/notices are uploaded. Earlier proofs remain dated history.

The user selected the kit's V2 design as authoritative. The inline SVG simplifies
the supplied merged-path concept; the separate PNG is secondary inspiration.
Next 16.4.6 / React/ReactDOM 19.3.1 / TypeScript 6.0.3 remain static-export only. Public
routes cover home/demo/integrations/benchmarks/docs and six guides; dashboard
retains labeled fixture and actual local API modes. Responsive layouts, themes,
keyboard graph inspection, preflight/receipts/jobs and visible failures remain.

The build emits canonical/social URLs, robots.txt and sitemap.xml only
under an explicit validated public build origin. Local exports discourage
indexing; dashboard always carries noindex. Published-mode metadata has eighteen
checks. The reserved CI test origin is not a deployment. See
[deployment instructions](WEBSITE_DEPLOYMENT.md).

Released-source post-merge 48769168827 and tag 48770868495 pass all source/security
jobs, including Linux's real-container/browser suites. The browser suite covers
nineteen dashboard checks in each of Chromium/Firefox/WebKit, thirty V2 checks,
twelve Go-server checks, nine accessibility checks and thirty-two axe page/theme
states. Automated incompletes remain recorded; this is not physical-device or
formal accessibility certification. [CI](evidence/beta4-release-ci-final.json).

The historical Site 7 public export and retained builder produced Worker
81ff2fd71c53525b433808a13a679852ebf540ee3698ab7c75fe061fc85ee046. Its archived hosted hashes matched.

Custom-domain ownership, authenticated live providers and a real OpenCrawl endpoint
remain unverified. No model call, history upload, global provider configuration or
announcement is implied by the deployment. [Coordination](../HANDOFF.md).

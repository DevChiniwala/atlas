# Website implementation status

## Source changes on 2026-12-12

[PR #50](evidence/pr50-ci-verified.json) integrated the homepage and README.
PR #51 merged as `0195731` after the [tested merge](evidence/pr51-ci-verified.json)
and protected master produced the same tree. [Local checks](evidence/pr51-local.json) cover the simulated Product Lab,
local and sample session separation, six visible mobile sections, both themes
and the optional [waitlist](WEBSITE_WAITLIST.md). Its default build has no
signup route. The new browser scripts target this updated UI. Use the original
release checkout for the dated hosted checks below.

## Published site

Updated 2026-12-11. Public Site version 7 is live at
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

The released-source public export and retained builder emit Worker
81ff2fd71c53525b433808a13a679852ebf540ee3698ab7c75fe061fc85ee046; hosted hashes match exactly.

Custom-domain ownership, authenticated live providers and a real OpenCrawl endpoint
remain unverified. No model call, history upload, global provider configuration or
announcement is implied by the deployment. [Coordination](../HANDOFF.md).

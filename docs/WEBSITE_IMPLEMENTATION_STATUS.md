# Website implementation status

Updated 2026-11-26. The locked V2 website/dashboard is implemented and merged via
PR #3; packaging followed in #4. Private master bd46302 passed Linux/macOS/Windows
CI 45763131656. Current batch codex/release-readiness adds publication metadata
and local embedding protection; its CI/review are separate from baseline evidence.

The user selected the kit's V2 design as authoritative. The inline SVG simplifies
the supplied merged-path concept; the separate PNG is secondary inspiration.
Next 16.4.6 / React 19.2.3 / TypeScript 6.0.3 remain static-export only. Public
routes cover home/demo/integrations/benchmarks/docs and six guides; dashboard
retains labeled fixture and actual local API modes. Responsive layouts, themes,
keyboard graph inspection, preflight/receipts/jobs and visible failures remain.

The current batch emits canonical/social URLs, robots.txt and sitemap.xml only
under an explicit validated public build origin. Local exports discourage
indexing; dashboard always carries noindex. Actual exported artifacts pass fourteen
checks per mode. The reserved test origin is not a deployment. See
[deployment instructions](WEBSITE_DEPLOYMENT.md).

Baseline browser evidence includes nineteen workflow checks in each of three
engines, twenty-eight V2 checks, twelve actual Go-server checks, nine accessibility
smoke checks and thirty axe states with no serious/critical findings. This batch's
commands/results and source manifest are in docs/evidence/readiness-session.json;
source-specific CI and baseline evidence must not be conflated. This is not
physical-device or formal accessibility certification.

Remaining: current batch CI/review, actual hostname/hosting project and deployment
authorization, then verification on the actual HTTPS host. Live providers and
OpenCrawl remain separately configured/authorized tests. No public deployment,
model calls or global provider changes occurred. Coordination: [HANDOFF](../HANDOFF.md).
Historical records are preserved in docs/handoffs/2026-11-26-pre-readiness.md.

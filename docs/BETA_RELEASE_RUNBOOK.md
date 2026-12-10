# Beta release runbook

Published security version: [`v0.1.0-beta.2`](https://github.com/DevChiniwala/atlas/releases/tag/v0.1.0-beta.2),
source 89dda6996e6107e34f4e992b48f5677302b00d30. Workflow 47467657185 passed all
checks and publisher. All eight actual asset attestations/checksums and the actual
238-component SBOM schema pass; see beta2-release-* evidence. Native run 47471038060
passes all five targets, 15 checks each. Site version 5 is public from d7b0080d with actual
97-asset/header,12-route/browser and CSP denial-control proof. Historical beta.1
records are not substitutes for these results.

## Beta.2 publication checkpoint (complete)

Beta.2 was published after the dependency patch and version/notes changes passed
their protected integration checks. Keep beta.1 immutable and retain its public
security note. The owner notification gate below is already cleared; do not ask
for another inbox test or invent a vulnerability report.

This preparation/publication is complete. The new annotated tag object
1f89671204991df1dc96776bc5522daefbe34227 points to exact master89dda699.
Do not recreate it or replace its assets. The recorded native/hosted checks use
actual beta.2 bytes. Future releases require a new declared version and their own
source/package/hosted evidence; historical commands below are not instructions
to republish either existing tag.

For a future release, use a fresh checkout of the tested exact master commit.
Review the new declared version and notes through a PR, audit frozen dependencies,
build/package with that ATLAS_VERSION and verify clean build provenance before
creating its new annotated tag. The tag-triggered release
workflow reruns all source/platform/security checks before publication; do not
manually replace files or bypass it. Its source check requires the declared tag,
checkout and current remote master to match.

After publication, independently download/attest all eight files for that release,
validate its actual SBOM and execute the exact published native archives. Existing
release hashes/native reports cannot stand in for those results. Only then rebuild the
existing public Site with its unchanged origin and publication flag, update its
version-bound asset proof and repeat header/integrity/browser tests. Keep the
Site audience, source identity and original brand/design. A local candidate is
not an uploaded release or a hosted result.

## Current owner check

GitHub private vulnerability reporting is enabled. On 2026-12-04 the owner
confirmed **"Yes, I monitor it"** for the existing default notification destination.
Watching/custom email settings were inspected as DevChiniwala, and the ATLAS
Custom Security alerts subscription was saved and verified after reload. This
configuration/monitoring gate is cleared. Actual delivery of a report was not tested.
Do not create a fabricated vulnerability report or put sensitive material in an
issue to test this. GitHub's [repository reporting guide](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/configure-for-a-repository)
describes the supported reporting route. This owner-side check cannot be inferred
from an enabled API response.

In the repository, select **Watch > Custom > Security alerts**. In personal
[notification settings](https://github.com/settings/notifications), enable email
for **Subscriptions > Watching** and confirm that the destination is monitored.
GitHub's [private-report notification instructions](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/configure-for-a-repository#configuring-notifications-for-private-vulnerability-reporting)
explain this configuration. Owner confirmation of these settings is enough for
this gate; it does not establish delivery of an actual report or require a dummy
submission. Do not record an email address or private inbox content in evidence.

## Integrate the tested source

Use only DevChiniwala, a `codex/*` branch and a separate worktree. Preserve the
original master and Claude checkouts. Integrate only a currently open PR after
checking its expected head, current base and required checks. Historical #20–#23 and #32 are
merged normally into dd0e5cd with matching tested/merged trees. #32 PR and post-merge
CI passed all four jobs. Any subsequent source change still requires its own checks.

Master protection includes administrators, mandatory PRs, resolved conversations
and up-to-date platform checks bound to the GitHub Actions app. Force updates
and deletion are disabled. The solo-owner approval count is zero; no independent
review approval is implied. Refresh a stale PR with a normal merge of its current
base and wait for new checks. Never bypass protection. The `security` job is now
required alongside the three platform jobs. GitHub recorded the cross-spawn
critical advisory fixed after #23 integrated; do not dismiss any new advisory
instead of reviewing it. New dependency-major PRs require separate compatibility
work rather than automatic beta inclusion.

Review the final PR, package/runtime evidence and limitations. Require passing
Linux/macOS/Windows and security jobs on the final source. Inspect failed jobs;
do not reinterpret queued, refused, skipped or cancelled jobs as passing. If
GitHub refuses execution, do not raise billing limits or substitute laptop
self-hosted runners. The source candidate may remain public without a beta.

## Tag and verify the beta

Use a fresh clone of the integrated master in an owned directory on D: (or a
separate native Linux checkout), with Go 1.27.5, Node 22.24.0 and pnpm 10.33.2.
Run the README quickstart there. Verify that its HEAD is the currently tested
remote master, all tracked source is clean, and the declared version in
web/release.mjs is unchanged. Inspect any existing tag/release before proceeding;
never replace either.

The annotated `v0.1.0-beta.1` tag already exists at dd0e5cd (object
74d17878dcfbc393646090d843bb17b1e3653d53). Do not recreate or replace it. The
commands used after the clean-source check were:

```sh
node scripts/release-verify.mjs v0.1.0-beta.1
git push origin refs/tags/v0.1.0-beta.1
```

The tag workflow runs the reusable full CI before publication. Its publisher
checks that tag, checkout and master still match, builds five clean-provenance
runtime archives, retains notices, tests the native package, creates the
inventory-derived CycloneDX SBOM and attests the assets. It creates a new draft
prerelease before publishing; it does not overwrite existing release assets.
Inspect real workflow completion and downloaded assets. An uploaded local archive
or a prepared YAML file does not prove attestation or publication.

Download the release into a fresh owned directory. Validate every archive against
SHA256SUMS, then verify provenance for each archive:

```sh
gh attestation verify <archive> --repo DevChiniwala/atlas
```

Also check anonymous access, the prerelease flag and exact versioned asset URLs.
Keep platform scope honest: only the CI runner's actual architecture is native
runtime evidence. Beta.2 has recorded native results for all five advertised
targets; additional targets require their own execution evidence. Authenticated
agent/OpenCrawl behavior remains unverified; no paid calls are needed for release.

## Publish the existing website

Reuse Site `appgprj_6b0829817a648191b0ca4966bd0e4e1d` and its existing URL:
`https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site`. Preserve the
locked V2 design. Use the Sites skill/native source helper in the separate
`atlas-site-preview` repository; never upload the engine worktree, Git metadata,
ledgers, local policies, transcripts or credentials.

After the real release assets are anonymously available, build the released
source with these **build-only** values:

```text
ATLAS_PUBLIC_ORIGIN=https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site
ATLAS_RELEASE_PUBLISHED=1
NEXT_TELEMETRY_DISABLED=1
```

Run the static build, publication checks, web-smoke and a11y-smoke. Copy only the
validated static output and source provenance into the Site source repository,
preserving its hosting manifest/identity. Keep the archive unchanged after the
helper reports its source commit and archive hash.

For this already-public Site, preserve its audience and existing URL. Save the
exact pushed static source/archive, then deploy that saved version with the
native Sites flow. Do not change access to repeat the historical private/public
cutover. Observe the returned status; never call a pending deployment verified.

Verify anonymously over HTTPS: all 12 public routes, direct deep links, assets,
mobile/desktop and both themes, canonical/social/sitemap/robots metadata, actual
download checksums and the third-party notice file. Test the hosted dashboard with
synthetic stored/fragment tokens: it must discard them, remain in labeled fixture
mode and make zero API requests. Inspect actual hosting headers and document
limits; local Go-server headers do not establish public-host behavior. Preserve
the public dashboard's noindex policy.

Record source/tag/release/attestation IDs, Site source/archive/version IDs, actual
URLs and QA evidence. Update HANDOFF.md, IMPLEMENTATION_STATUS.md and RELEASE_AUDIT.md.
Do not announce launch readiness while an owner check or required gate is absent.

For this beta, repeat actual anonymous website checks with:

```sh
node scripts/hosted-smoke.mjs
node scripts/hosted-integrity-smoke.mjs
```

This is an explicitly online test of the canonical Site, separate from offline
core tests. It uses synthetic dashboard tokens, makes no privileged API call and
writes reports/screenshots under ignored `dist/`. Chrome is the default browser;
use the existing `ATLAS_BROWSER_CHANNEL=bundled` convention with installed
Playwright Chromium if needed. Record actual failures; historical missing-header
observations must not be relabeled as the current hosted result.

The integrity checker reads the version-bound `docs/evidence/site-current-build.json`.
Keep earlier beta-specific manifests intact. To check an explicitly selected
build, use `--build-proof path/within/repository.json`. The checker bounds local
JSON, rejects path/URL escapes and invalid hashes/counts, fixes the remote origin,
and records the selected file's SHA256. Invalid input invalidates an old success
record before network calls. These are observed bytes/headers, not signed identity
or authorization to land code. Compare historical manifests to their actual
deployment versions; do not overwrite or relabel them for a later export.

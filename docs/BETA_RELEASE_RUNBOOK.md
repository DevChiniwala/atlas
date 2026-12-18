# Beta release runbook

## Next corrective beta

**Avoid `atlas prune` on beta.4, even with `--dry-run`.** The binary predates
the cleanup and receipt integrity fixes. The warning is also on the
[beta.4 GitHub release](https://github.com/DevChiniwala/atlas/releases/tag/v0.1.0-beta.4).
Run the [upgrade and release checks](QUALITY_PLAN.md)
on the next candidate. Validate the existing public site with the
[Site 8 profile](WEBSITE_DEPLOYMENT.md) until an approved Product Lab deployment.

### Prepare and verify the replacement draft

Beta.6 supersedes the unpublished beta.5 draft. Keep its tag and archive
history intact. Use only evidence tied to the beta.6 commit and archive
checksums when qualifying beta.6.

Before tagging, approve release notes for the selected version. The tag workflow
builds, attests and uploads the eight candidate files to a GitHub draft. The
draft stays private. Share only the matching archive, manifest, checksum list
and pinned beta.4 archive with authorized testers. Have them verify the candidate
archive's exact source and tag using the [attestation instructions](https://cli.github.com/manual/gh_attestation_verify).
Use disposable repositories and restricted transfer for redacted reports.

Check out the exact candidate source in a clean directory. Install the pinned
workspace dependencies and a Chromium browser. Use native Node and Docker.
Run with Go, pnpm and a local Linux Docker engine that enforces resource limits.

~~~sh
ATLAS_CANDIDATE_ASSETS=/path/to/candidate-assets \
ATLAS_BETA4_ARCHIVE=/path/to/atlas-beta4-native-archive \
ATLAS_CANDIDATE_REPORT=/path/to/new-native-report.json \
ATLAS_BROWSER_CHANNEL=bundled pnpm test:package
~~~

For PowerShell set the four variables with `$env:NAME = 'value'` for the test
session. The checks build the verifier from the extracted package, verify
five fixture variants, run the real container regressions, rehearse upgrade
with the packaged binary and verify a fresh browser receipt plus cancellation.
A report is written only after success. Treat reports as trusted tester
evidence. The promotion job checks contents and digests.

After the tag workflow prepares the draft, its qualification jobs download
and attest the matching draft archive, manifest and checksums. They run the
full package suite on standard GitHub-hosted Linux x64, Linux ARM64 and Intel
macOS runners. The Intel job provisions Docker with Lima. Each job uploads
only its completed report as `beta-candidate-<target>` for 14 days. Download
the reports from the exact tag run. If a hosted target fails, inspect the
failure before repeating it or using a trusted native host.

Run the same qualification on a trusted Apple silicon Mac and a Windows x64
host with a Linux Docker engine. GitHub's standard Apple silicon runner lacks
the nested virtualization needed by the Docker setup. Missing or skipped
results hold publication. After approval, the repository owner dispatches
`beta-release` on `master` with the tag and a JSON array of the five reports.
The job verifies the unchanged draft and all eight attestations before
publishing. Run anonymous delivery checks before switching site links.

### Rehearse an upgrade from beta.4

Use the [existing release archive](https://github.com/DevChiniwala/atlas/releases/tag/v0.1.0-beta.4)
for the current OS and architecture. Keep the archive intact. Build the
candidate CLI in `bin/`, install the workspace dependencies with the frozen
lockfile and populate the pnpm cache first. Then run the following command
in the source checkout with the archive's actual path.

```sh
pnpm test:upgrade PATH_TO_BETA4_ARCHIVE
```

On Windows, run the rehearsal with the system ZIP reader available at
`%SystemRoot%\System32\tar.exe`. The current scripts select it explicitly
under Git Bash. Run historical tagged Windows package checks from PowerShell
so an older script cannot pick GNU tar first. See the [reader comparison](evidence/windows-zip-upgrade.json).

This opt-in rehearsal compares the archive length and SHA-256 with the
[retained release record](evidence/beta4-release-verification.json) before
extracting the checked bytes. The older package installs its production
dependencies from the offline store without install scripts. Node 22's
experimental SQLite API is used solely in this test. The test creates its
own Git project and deliberately unverified beta.4 receipt, adds dated
fixture rows, checkpoints the database and operates on a separate copy.
It takes no user ledger as input. It never invokes cleanup on beta.4.

Require three unchanged previews, one explicitly applied cleanup, an empty
second pass, preservation of the seven protected records and original
database, readable earlier evidence, a successful explicit schema
migration, and refusals after altering a receipt
or its storage key. Inspect the separate PASS, stale-input and compare-and-swap
controls in CI. The [Windows and WSL runs](evidence/policy-local.json) used
schema 4 on both sides. They cover compatibility with that release. The [ledger tests](../internal/ledger/upgrade_test.go)
exercise the older migrations. Also run
`go test -race -count=1 ./internal/ledger -run 'TestLegacyLedgerContinuity|TestV3Migration|TestExistingLedgerModes'`
to check rollback, retry and missing historical provenance.

For pull requests that update the release or upgrade harness, the existing
[native validation workflow](../.github/workflows/published-release.yml)
keeps the already attested beta.4 download in the runner's ignored `dist/`
directory. It checks the digest again before handing the archive to the
rehearsal and never uploads the binary. A separate step builds the candidate
from the tested merge, checks the clean source commit, and records the
candidate digest in `upgrade-rehearsal.json` next to the original native
release report. The checkout does not persist Git credentials. The extra
step has no attestation token. Manual release verification keeps its existing
scope. When advancing the PR pin, update the baseline and archive checks
together. Do not substitute earlier upgrade results for a new release check.

## Beta.4 publication checkpoint (complete)

Beta.4 is published from 619f3e4b1af4c2a54436762e45ef31fa49777da2, release 478091674, at
2026-12-11T11:43:58Z. PR #46 merged normally after all four current-head checks;
tested and integrated tree 88962386e9868732ac6e6c2ab3f3a877be1549c6 match.
Automatic master 48769168827 passes all four required jobs. Annotated tag
669f7b92719cdfafb717eb670b738699aebe2b89 points to that exact source.
[Preparation CI](evidence/pr46-ci-verified.json), [master CI](evidence/pr46-master-ci-final.json).

Tag workflow 48770868495 passes all five source/platform/security/publisher jobs.
All eight actual anonymous downloads, sizes/digests/checksums and exact repo/
workflow/tag/source attestations pass with self-hosted runners denied. The actual
published SBOM contains 238 components and passes structural CycloneDX 1.6 schema;
format annotations are not asserted. The local Windows inventory's 237 components
is a different scope. [Release](evidence/beta4-release-verification.json),
[tag CI](evidence/beta4-release-ci-final.json).

Native run 48776395204 passes all five actual published archives, 15 logical
checks/14 commands each, including both linked version spellings. Original ZIP/
report digests, clean source/script and job timing are verified. These are static
and mock checks, separate from real Linux CI Docker execution and live providers.
[Native proof](evidence/beta4-native-published-five.json).

[Site 8](evidence/site8-hosted.json) superseded this deployment.
Historical Site 7 succeeded at 2026-12-11T16:07:24.528003+00:00, from
separate source 216d4a33b80430aa76890f721021e4f6f686c316. It links verified beta.4 packages. Actual
anonymous hosted checks pass all 97 byte hashes/five headers, HTTP controls,
12 public routes, both themes at 320–3840px, mobile navigation, five download
links and six fixture dashboard tabs. Normal CSP/page errors and API requests
are zero; an unapproved inline script is blocked. Existing identity/public
audience/design/builder are preserved. Only static output/notices are hosted.
[Deployment](evidence/beta4-site-deployment.json),
[browser](evidence/beta4-hosted-smoke.json), [integrity](evidence/beta4-hosted-integrity.json).

Do not recreate beta.4, repeat its native dispatch or deploy unchanged Site bytes.
Prior tags and assets stay immutable. The native pin was promoted through
the protected workflow. Procedures below apply to
future versions or explicitly labeled historical actions.

## Beta.3 publication checkpoint (complete)

PR #42 integrated normally at 83f4d80 after all nine relevant jobs passed. New
annotated tag 426bb1e7dbf4ecb7363843e1951ed6e4f6e92e16 resolves to that exact
source. Release 477290732 published 2026-12-10T20:37:56Z. Do not recreate the tag,
replace assets, repeat native dispatch or redeploy unchanged Site bytes.
Beta.1/beta.2 and prior Site proofs remain intact; beta.1 retains its advisory.
The owner notification gate is already cleared; do not repeat it or invent a
report. Commands below describe future release
procedures or explicitly labeled historical actions, not republishing instructions.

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

## Confirmed owner check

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
inventory-derived CycloneDX SBOM and attests the assets. For the corrective
beta, tagging prepares a draft. Follow the separate promotion procedure above.
Inspect real workflow completion and downloaded assets. An uploaded local archive
or a prepared YAML file does not prove attestation or publication.

Download the release into a fresh owned directory. Validate every archive against
SHA256SUMS, then verify provenance for each archive:

```sh
gh attestation verify <archive> --repo DevChiniwala/atlas
```

Also check anonymous access, the prerelease flag and exact versioned asset URLs.
Keep platform scope honest: only the CI runner's actual architecture is native
runtime evidence. Beta.3 has recorded native results for all five advertised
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

Repeat anonymous checks for Site 8 with the following commands. When a
Product Lab release is approved, use the separate [deployment checks](WEBSITE_DEPLOYMENT.md).

```sh
node scripts/hosted-smoke.mjs --require-headers --site-version=8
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

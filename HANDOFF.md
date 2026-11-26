# ATLAS coordination handoff

Updated 2026-11-26. This is the current coordination record. Prior records are
preserved in [pre-readiness history](docs/handoffs/2026-11-26-pre-readiness.md).

## Integrated baseline

Private repository: DevChiniwala/atlas. The user explicitly approved normal merges
of PR #3 then #4 after CI. Both are merged: #3 at `8c4acb4`, #4 at
`bd463025b0f551cf9d6c11f04f47c8b395aaa1ba`. The master tree matches the tested
candidate. [Master CI 45763131656](https://github.com/DevChiniwala/atlas/actions/runs/45763131656)
passed Linux, macOS and Windows, including native extracted packages; Linux also
ran Docker and browser suites. Exact records: docs/evidence/master-integration.json
and master-ci-bd46302.json. Master was observed without server branch protection;
no settings changed, force merge or administrative bypass was used. ATLAS's own
staging CAS gate is separate from GitHub branch protection.

## Current batch and ownership

Worktree: `D:/OpenSource/repositories/atlas-codex-readiness`, branch
`codex/release-readiness`, based on master bd46302. Implementation commit `dfcf275` is pushed in
[PR #5](https://github.com/DevChiniwala/atlas/pull/5). Current head and CI outcomes
are authoritative on that PR; baseline CI is separately identified below. Keep all new work/caches on D:.
Preserve the original checkout's uncommitted CI work, Claude's worktree, and the
separate UI/release worktrees. This batch requires its own CI/review; baseline CI
is not evidence for new source. No new merge authorization is inferred from the
specific approval for #3/#4.

## Codex completed work

- Locked V2 website/dashboard is integrated: component-based dashboard, interactive
  keyboard-accessible graph, real branch preflight/evidence/policy/receipt/job
  inspection, local/fixture distinction, six-scene labeled simulation, guides,
  responsive layouts and dark/light themes. The Go API remains authoritative.
- Development packaging is integrated: all five targets required, actual ZIP/tar.gz,
  checksums/provenance, executable modes, symlink rejection, complete notices,
  exclusive packaging lock, native extraction and clean-checkout audit tooling.
- This batch adds validated build-time public origins, per-route canonical/social
  URLs, static robots/sitemap files and permanent dashboard noindex. Local builds
  default to noindex/disallow-all and no public canonical. No runtime Next server
  or API routes were introduced. Public hosting remains unconfigured.
- The local Go server now denies framing and restricts base/object embedding;
  regression tests include unauthenticated/error responses. API JSON contracts
  are unchanged. External hosting headers are not configured by this change.
- Native Ubuntu-24.04 WSL2 validation used the downloaded master Linux amd64
  package, checksum-verified native Node and pnpm, a Linux filesystem, nonroot
  execution and production dependencies without lifecycle scripts. Static
  conflict/control and NOT_VERIFIED outcomes passed. Additional WSL Docker checks
  passed individual branches, combined FAIL/PASS and stale/failed landing denial.
- Static publication checks inspect actual exported HTML/robots/sitemap in both
  modes. CI tests local mode before packaging and a separate test-origin public
  build afterwards. Deployment instructions: docs/WEBSITE_DEPLOYMENT.md.
- CI coverage correction: Linux runs image-enabled verification tests with race
  detection after building the verifier image, retaining ci-verification-tests.txt.
  The initial cross-platform run deliberately has no image; its container skips
  must not be mistaken for execution. Pipeline failure propagation is explicit.
- CI provenance correction: publication smoke generates tracked evidence, so it
  now runs after the source fingerprint and packaging. A separate assertion
  requires clean source at the exact checkout SHA. Earlier d6b86cd archives were
  correctly marked dirty and were rejected by the independent download check;
  they are not accepted as clean release evidence.

## Validation for this batch

Pinned local tools: Go 1.27.1, Node 22.23.4, pnpm 10.33.2. No model calls or global
provider configuration changes. Exact commands, results, changed-file hashes and
known harness correction are retained in docs/evidence/readiness-session.json.

- `node scripts/check.mjs`: 11 Go packages, vet/build, 40 Node tests and static
  export/typecheck passed. Docker tests skipped in this initial no-image run;
  they passed separately with the explicit immutable local image. One
  Git-version-dependent multiple-merge-base test remains inapplicable locally.
- `go test -v -count=1 ./internal/verification` with ATLAS_TEST_IMAGE passed real
  isolation/failure/missing-command/timeout/cancel/redaction/recovery/CAS tests.
- Fresh `node scripts/demo.mjs` passed Docker individual PASS, incompatible FAIL,
  compatible PASS and failed/stale/repeated landing rejection.
- Both-mode `node scripts/publication-smoke.mjs`: 14 checks per mode passed. The
  test origin is https://atlas.example.invalid, not a deployed hostname. Default
  local export was rebuilt afterwards.
- Browser checks and exact results are in readiness-session.json. Existing baseline
  evidence also includes three engines and axe; do not confuse baseline and batch
  execution. Both required web/a11y commands passed before pushing this branch: 12 actual
  Go-server checks and 9 accessibility checks; V2 28 and Chromium workflow 19 also passed.
- WSL master-package evidence: wsl-smoke.json and wsl-docker-demo.json. This tests
  master bd46302, not a native WSL build of this batch's source changes.

## Local previews

Website development preview: http://localhost:3001. Local engine: loopback 7431,
private token URL opened by the local helper. Never record that token. Port 3000
belongs to another app. Validate executable/path before stopping a listener.
Browser smoke owns 7431 briefly, then restores the previous preview.

## Remaining work and next action

Review current PR #5 checks and obtain merge authorization. Deployment needs the
chosen hostname/hosting project and explicit authorization. Minimal live provider
calls need quota approval; real OpenCrawl needs an endpoint and credential-variable
name (never a secret in chat). Those questions are pending. Signing/public
publication is not authorized. No external deployment or authenticated provider/
OpenCrawl verification is claimed.

OpenCrawl search/discovery is mock-verified. Board posting currently returns a
sanitized preview and authorization-required result; there is no implemented
approved-write path. Capture remains off. Unsupported configurations return
UNKNOWN/NOT_VERIFIED. Hooks are bypassable; local hashes are not identity
signatures; SQLite leases are single-host advisory coordination. Linux arm64 and
macOS amd64 packages are cross-built, not natively executed. Physical-device,
formal accessibility and field performance certification are not claimed.

Current implementation/acceptance maps: docs/IMPLEMENTATION_STATUS.md and
RELEASE_AUDIT.md. Keep the development-build designation until remaining required
release evidence and decisions are resolved. Never promise background work.

# ATLAS v0.1.0-beta.4

Parallel agents. One verified result.

This beta packages the reviewed integration and initialization fixes after beta.3.
Core offline Git/TypeScript preflight, exact candidate verification, immutable
receipts and explicit staging compare-and-swap remain the integration boundary.
The public demo uses labeled fixtures; actual project data and execution stay local.

## Changes

- Policy initialization rejects observed directory/file aliases, including Windows
  junctions, before creating the ledger. Existing regular policy content is preserved;
  new policy remains incomplete and unapproved. Root handles do not establish a
  filesystem transaction against concurrent same-privilege mutation.
- Task lifecycle updates retain every retry transition when timestamps repeat.
  Status and event writes are atomic; rejected updates return exit 2 and storage
  failures exit 4. Completion is advisory and cannot authorize integration.
- API query diagnostics identify operations without raw request/backend values.
- React and ReactDOM both use19.3.1, with a real rendering regression. Playwright
  uses1.65.2 and Node typings stay on supported22.x. TypeScript remains6.0.3;
  the incompatible TS7 Compiler API upgrade is excluded.
- Focused CLI handlers, corrected setup/API/contributor guides and the approved
  existing logo/five factual README diagrams replace unsupported proposal claims.

Real before/after regressions and exact commands are retained in
docs/evidence/infrastructure-regressions.json, init-alias-regression.json and
product-review-local.json. Those records have their own source and test scope;
they do not replace this tag's workflow or published-archive native checks.

The bounded Codex stream handling, both linked CLI version spellings, Go 1.27.5 /
Node 22.24.0 security pins and patched dependencies from beta.3 remain. This update
does not upgrade the compiler API, invoke models or approve user-project commands.

## Install and verify

Use the archive for your platform from this release after it is published. Verify
SHA256SUMS and build provenance, then extract into a directory you own. Use Git
with merge-tree --write-tree, Node 22.24.0 and pnpm 10.33.2:

~~~sh
pnpm install --prod --frozen-lockfile --ignore-scripts
./bin/atlas version
./bin/atlas --version
./bin/atlas doctor
pnpm demo
~~~

Windows uses .\bin\atlas.exe. Initial dependency installation requires network
unless cached; subsequent static preflight needs no network, model key or agent.
The archives contain multiple runtime components, not a standalone Go binary.
Use gh attestation verify with the exact repository/workflow/tag/source policy
described in docs/BETA_RELEASE_RUNBOOK.md. Checksums/provenance do not prove
security or your project's integrated correctness. SBOM scope is installed Go/JS
runtime and build/test dependencies, not OS or verifier-image contents.

## Verification and limits

The tag workflow must pass source/platform/security checks before publishing a
new prerelease with eight assets. Cross-compilation or source CI is not native
execution of every published archive. Consult the actual tag and native-five
workflow results; earlier beta.3 results cannot establish beta.4 native execution.
Targets without matching published-archive evidence remain experimental.

Docker and an explicitly approved immutable-image policy are required for executed
project checks. Missing/skipped/failed checks cannot become PASS; no host fallback
exists. Branch, target or policy changes require new verification. Containers are
defense in depth, not hostile multi-tenant isolation. Init, tasks, hooks, claims,
history and board acknowledgments cannot authorize landing. The HTTP API contract
is unchanged; task updates are CLI-only.

Claude/Codex and OpenCrawl have offline/mock coverage. Authenticated model runs
and a real OpenCrawl workspace remain unverified and opt-in. No telemetry,
transcript capture, upload or model call is enabled by default. Unsupported
TypeScript configurations return UNKNOWN. The24 benchmark fixtures are synthetic,
not measured agent productivity. Accessibility checks are scoped, not certification.

## Upgrade and reporting

Keep earlier tags/assets intact; extract upgrades separately and review policy /
image changes before approving execution. Stop the server before removal, uninstall
explicitly added hooks first, and preserve project ledgers/Git common directories.
Report sanitized defects through issues and vulnerabilities through SECURITY.md's
private route. Never put credentials or private transcripts in public reports.

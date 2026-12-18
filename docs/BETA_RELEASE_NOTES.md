# ATLAS v0.1.0-beta.6

This corrective beta protects local history, checks the exact commits reviewed
in the dashboard, and guides new users through offline conflict detection
before Docker verification.

## Upgrade from beta.4

**Avoid `atlas prune` on beta.4, even with `--dry-run`.** Beta.4 can delete
eligible local ledger history during a preview. Keep your project ledger and
Git common directory intact and extract the new archive in a separate directory.
A preview in beta.6 leaves retained records unchanged. Applying cleanup is a
separate explicit action. An upgrade cannot restore deleted records.

## Changes

- Website V3 adds onboarding pages and a more navigable local dashboard with
  a timeline, command palette, and receipt details. Its public demo is labeled
  as a fixture and uses no model account.
- Local coordination compares intents on active tasks. SQLite serializes
  concurrent writes and upgrades older ledgers to schema 5, which adds query
  indexes. Receipt review and cleanup work on schema 4 before an explicit
  upgrade with `atlas init`. Dashboard shutdown waits for verification jobs to cancel
  and clean up within a bounded window.
- The local MCP interface adds doctor, graph, inspection, receipt, and
  task operations. Those operations use the CLI's local policy and state.
  The beta.5 draft remains unpublished. Beta.6 requires fresh qualification
  on its own archives.

- Receipt lookup, dashboard summaries, graph coverage and staging validate the
  receipt ID and digest before using evidence. Earlier receipts stay readable.
  Landing requires the current verification proof for the exact candidate,
  policy and target.
- Verification binds to the commit OIDs shown in the dashboard review. The local API
  rejects moved inputs and extra job options, and a saved receipt never starts
  checks. The dashboard adds receipt search, active-lease details, a combined
  tree view and direct links from preflight to verification.
- Download and demo pages lead with an offline TypeScript contract break. The
  fixture has two individually valid branches that Git can combine cleanly.
  ATLAS reports the changed field and affected caller. A compatible pair gives
  a control result.
- GitHub is the feedback channel. Use the
  [first-run issue form](https://github.com/DevChiniwala/atlas/issues/new?template=first_run.yml)
  for onboarding and product feedback. Use
  [private vulnerability reporting](https://github.com/DevChiniwala/atlas/security)
  for security issues. Keep source, credentials and dashboard URLs with access
  tokens out of public reports.

## Install and try the demo

Use the archive for your OS and architecture. Check its SHA-256 against
`SHA256SUMS` and verify its build attestation before extracting. The archive
contains the CLI, TypeScript analyzer and static dashboard. Use Git with
`merge-tree --write-tree`, Node 22.24.0 and pnpm 10.33.2.

~~~sh
pnpm install --prod --frozen-lockfile --ignore-scripts
./bin/atlas doctor
pnpm demo --text
~~~

On Windows, run `.\bin\atlas.exe doctor` in PowerShell. The initial install
needs network access unless the package dependencies are cached. The demo
then runs offline in disposable Git repositories. Expect `CONTRACT_BREAK`
and `NO_DETECTED_CONFLICT` with `NOT_VERIFIED` receipts.

For executed verification, follow the
[verification guide](https://github.com/DevChiniwala/atlas/blob/v0.1.0-beta.6/README.md#verify-an-exact-candidate-in-an-isolated-container)
to build the local Linux verifier image and run the combined fixture. Require
an explicitly approved verification policy before running checks on your own
project. Missing, skipped or failed checks cannot produce a PASS receipt.

## Verification and limits

The release process requires the exact attested draft archives to pass the
offline, Docker, beta.4 upgrade and dashboard checks on five native targets.
See the [release runbook](https://github.com/DevChiniwala/atlas/blob/v0.1.0-beta.6/docs/BETA_RELEASE_RUNBOOK.md)
for the evidence and attestation procedure. Build provenance describes the
distributed files. Each project needs its own verification before landing.

Docker provides bounded execution and requires a local Linux engine. The
static analyzer has limited TypeScript coverage and reports UNKNOWN when
required evidence is missing. The web demo uses labeled fixtures. Authenticated
agent and OpenCrawl workflows remain opt-in and outside this release check.

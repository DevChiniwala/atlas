# ATLAS coordination handoff

Updated 2026-12-11. Read ATLAS_MASTER_BUILD_PROMPT.md and AGENTS.md first.
The [pre-beta.4 records](docs/evidence/pre-beta4-document-archives.json) retain
the previous handoff/status/audit verbatim, including their dated pending states.

## Current publication and beta.4 preparation

Beta.3 remains published from 83f4d80a97777f1b4633a90dc7e86ec5e1159173, release 477290732.
All eight actual downloads/checksums/exact-source attestations and five actual
native archives have scoped evidence. [Release](docs/evidence/beta3-release-verification.json),
[native](docs/evidence/beta3-native-published-five.json). Do not replace those
tags, assets or reports. Its238-component SBOM passes structural CycloneDX 1.6;
format annotations were not asserted.

Existing public Site 6 remains at https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site
from separate source 0afa6f7f, deployment appgdep_6b1b739dfc808191923685bdbfaf0dc5.
Its97-asset/header/12-route/browser/CSP-control checks pass for that exact version;
it links beta.3 and uses fixture data. No beta.4 hosted result is claimed.
[Site evidence](docs/evidence/beta3-site-deployment.json).

Beta.4 is the new declared candidate, not a published release. Its source starts
at merged master 102405f, includes the reviewed fixes, and needs its own protected
PR checks, clean-source build, exact new tag workflow, eight-file verification
and native-five execution. Source/download version changes alone prove none of
these gates. The web publication flag remains off by default; existing native
PR compatibility continues to select verified beta.3 until a later promotion.

## Codex completed work

- PR 44 normally merged0df94bb after all 9 relevant jobs and five native artifact
  bindings passed. Post-master 48722928528 passes all 4. Originals24–27 are merged.
- PR 45 normally merged102405f after all 4 final-head jobs passed. Actual tree 1b3ed232
  matches tested0e0128f. Four artifact ZIP digests/10 phase reports verify exact
  source/hash/freshness. All24 synthetic Docker expectations, five demo modes
  with individual PASS/combined FAIL and PASS, and four required Docker regressions
  pass. Three mocked-API browsers pass19 checks each; web 12/a11y 9/site 30/axe 32 have
  zero selected-case violations, with incomplete axe findings retained.
  [Public integration record](https://github.com/DevChiniwala/atlas/pull/45#issuecomment-7616696854).
- Original29/31/39/40 are indirectly merged; only28/30 remain held. Do not merge
  Node 26 typings into the supported22 runtime or replace TypeScript 6.0.3 with
  TS7's incompatible Compiler API. Existing change-request reviews are recorded.
- Source fixes reject observed init symlink/junction aliases before ledger creation,
  preserve existing policy bytes, retain retry events at repeated clocks, roll
  back task status on event failure, distinguish exits2/4 and omit raw API query
  values from diagnostics. Task completion remains advisory. Real before/after
  [task/privacy](docs/evidence/infrastructure-regressions.json) and
  [init](docs/evidence/init-alias-regression.json) regressions are retained.
- React/DOM19.3.1 actually render together; Playwright 1.65.2 and Node 22 typings
  have scoped tests/notices. Guides follow the authoritative17-route Go API.
  The approved logo and five locally rendered README diagrams are retained.
  [Local 17-command proof](docs/evidence/product-review-local.json).

Automatic master run 48758587724 is complete: all four required jobs PASS, including
actual Linux Docker/browser stages. [Exact master result](docs/evidence/pr45-master-ci-final.json).
Never repeat the finished PR 45 merge or its CI confirmation.

### Beta.4 local preparation completed

All22 local commands PASS at clean 059a920: focused10, Go race16 packages/220 pass
records with four explicit no-image skips, vet, both actual CLI version spellings,
Node 140, formatter/static build, web 12/a11y 9, workflow lint, clean five versioned
builds/packages, native Windows 15 checks and237-component structural SBOM. Format
annotations are not asserted. [Exact commands/source/hash scope](docs/evidence/beta4-candidate-local.json).
Historical generated files and archived documents are verified byte-for-byte.
New final-head protected CI/tag/downloads/attestations/native-five remain separate
gates; check the beta.4 preparation PR state before acting. No release is inferred.

## Ownership, authorization and limits

All new work/tools/caches/evidence stay on D:/OpenSource; use DevChiniwala only,
without switching global auth. The owned candidate is atlas-beta4-release-dec11 /
codex/beta4-release-dec11. Freeze prior review/release branches and Site source.
Original master 8a549ba has three tracked edits and untracked scripts/ci-step.mjs;
Claude foundation-wave-a1bcdf8a is separate unpublished work. Never reset, clean,
rebase or concurrently edit either worktree.

The owner requested the next verified beta after the review merges. Use normal
expected-head protected integration and the existing new-tag workflow; no direct
master pushes, force updates, asset replacement or billing changes. Required
checks are Linux/macOS/Windows/security, strict and Actions-app-bound, admins
included, conversations resolved. Review count0 is not independent human approval.

Paid provider approval is unanswered and no real OpenCrawl endpoint is supplied.
Mocks/auth-status checks are not live interoperability. No model calls, transcripts,
remote history uploads, board posts, global agent changes or announcements.
The owner already confirmed security-inbox monitoring; do not ask again or create
a dummy report. Containers are defense in depth; hooks/claims/tasks are advisory.
Unsupported analysis is UNKNOWN; missing checks NOT_VERIFIED; hashes are not
identity signatures. This is an early beta, not production certification.

## Validation and next action

Use Go 1.27.5, Node 22.24.0, pnpm 10.33.2. On Windows dot-source
D:/OpenSource/Enter-OpenSource.ps1, then select the owned worktree explicitly.

- go test -race ./...; go vet ./...; go build -o bin/atlas.exe ./cmd/atlas
- pnpm test; pnpm format:web:check; pnpm --filter @atlas/web build
- node scripts/web-smoke.mjs; node scripts/a11y-smoke.mjs
- node scripts/build.mjs; node scripts/check-build-provenance.mjs
- node scripts/licenses.mjs; node scripts/package.mjs; node scripts/package-smoke.mjs
- node scripts/release-sbom.mjs with matching ATLAS_VERSION=0.1.0-beta.4 builds

Fixture browser checks require approved ATLAS_DEMO_EVIDENCE. Preserve generated
historical reports byte-for-byte; record new source/time/commands/hashes separately.
Local no-image skips are not Docker passes. Existing source evidence cannot replace
new candidate/tag/native evidence. Finish beta.4 through its own gates, preserve
old releases and record the exact source/tag/run/assets/native scope. Any later
Site update needs its own static bytes, deployment result and hosted QA.

# Roadmap

Start with the [ranked quality plan](QUALITY_PLAN.md) for effort estimates,
acceptance tests and reasons to defer larger changes. [Implementation status](IMPLEMENTATION_STATUS.md)
and the [release audit](RELEASE_AUDIT.md) distinguish available builds.

1. **Corrective beta.** The published beta.4 predates preview-first cleanup
   and receipt integrity fixes. **Avoid `atlas prune` on beta.4, even with
   `--dry-run`.** The [Windows upgrade rehearsal](BETA_RELEASE_RUNBOOK.md#rehearse-an-upgrade-from-beta4)
   passed. Require the five native upgrade reports on the review PR.
   Verify the actual replacement packages separately.
   Release and Site updates require separate approval. Preserve all prior assets.
2. **First successful integration.** Trial the new [compact demo](evidence/demo-short.txt),
   read-only policy check and verified receipt flow with five willing users.
   Measure where they need help and whether they can explain a blocked gate.
3. **Trust and performance.** Bind reviewed commits and policy to the server
   job through an opt-in protocol extension. Measure summary reads and
   cursor paging against today's [response sizes](BENCHMARKS.md#dashboard-read-cost).
4. **Evidence quality.** Exercise real TypeScript project layouts, collect
   compatible controls and evaluate stale decisions. Keep all 24 labeled
   synthetic cases. Test live agent interoperability only with consent.

[Site 8](WEBSITE_DEPLOYMENT.md) still links beta.4. The initial signed-in
provider trials, distributed identities and cross-machine coordination remain
future work. Keep the supported Node 22 / TypeScript 6 toolchain until the
major-version compatibility gaps are addressed.

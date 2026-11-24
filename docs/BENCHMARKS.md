# Reproducible synthetic benchmark

Build `bin/atlas` (or `.exe` on Windows), install pinned dependencies, then run `pnpm bench`. The harness generates 20 deterministic temporary repositories and writes raw source, input/base/tree OIDs, classification, environment and observed elapsed times to `docs/evidence/benchmark.json`.

Ten labeled incompatible changes cover renamed/removed/retyped fields, required fields/arguments, unions, return shapes, enums and schema version literals. Ten compatible controls cover backward-compatible additions, widening and equivalent contracts. All inputs typecheck individually. All combinations are Git-clean and edit separate files, so Git-only and file-overlap detect none of these deliberately selected contract cases.

The recorded run detected 10/10 labeled conflicts and no false positives on the 10 controls. This is a small designed corpus, not an estimate of real-world precision/recall. Timings are one observation per fixture on the recorded machine, not a statistically controlled performance comparison. Full container integration is tested separately by the two-case demo; there are no real-agent, OpenCrawl, recovery-cost or productivity benchmark results.

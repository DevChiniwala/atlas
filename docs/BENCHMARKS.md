# Reproducible synthetic benchmarks

## Snapshot reader

Build the CLI for your platform in `bin/`, then run `node benchmarks/snapshot.mjs`.
It creates its own disposable Git repository and reports three serial CLI
invocations. The fixed rename-field scenario contains two TypeScript files and
126 unchanged text files. The probe checks both input commits, candidate tree,
TS2339, rejection, repeatable report hash, an unchanged checkout and absence
of a newly created ledger.

| Windows x64 source | Run 1 (ms) | Run 2 (ms) | Run 3 (ms) | Median (ms) |
| --- | ---: | ---: | ---: | ---: |
| [b4c8bd2, one process per blob](evidence/snapshot-before.json) | 29347 | 28970 | 28955 | 28970 |
| [0be086f, bounded batches](evidence/snapshot-after.json) | 6354 | 6166 | 6179 | 6179 |

These six observations include Git, CLI and TypeScript startup on one
Ryzen 7 7435HS host. The first revision ran before the second. Background
load and cache warmth were uncontrolled. The report hashes match after
excluding only the changing repository location. This small comparison
does not estimate performance on other hardware, large TypeScript programs
or container verification.

The reader budgets the [tree listing](https://git-scm.com/docs/git-ls-tree)
before fetching [binary-safe object batches](https://git-scm.com/docs/git-cat-file#_batch_output).
It verifies every blob against its tree ID and bounds both payload bytes
and framing. One full-budget blob uses a bounded individual read.

## Dashboard read cost

```sh
go test -run '^$' -bench '^BenchmarkDashboardReads$' -benchtime=10x -count=3 -benchmem ./internal/api
```

[Raw output](evidence/receipt-regressions.json) from Windows x64, Ryzen 7
7435HS and Go 1.27.5. Each row reports a single response size and the median of
three ten-request means. Allocation figures include the Go HTTP test recorder.
Setup used the normal SQLite receipt transaction with synthetic failed checks,
one 16 KiB ASCII log, two symbols, one dependency and one session per record.

| Route | Stored receipts | Bytes per response | Median ms per request | Median bytes allocated per request |
| --- | ---: | ---: | ---: | ---: |
| state | 1 | 36,265 | 0.344 | 193,430 |
| state | 100 | 2,383,702 | 17.674 | 24,956,660 |
| graph | 1 | 2,805 | 0.225 | 18,953 |
| graph | 100 | 271,681 | 2.588 | 1,948,122 |

The v1 state window repeats evidence inside recent events and the 30 latest
receipts. The graph endpoint returns all recorded graph rows. Response sizes
can vary slightly with timestamps. These are in-process handler costs.
Transport, network latency, rendering, verifier execution and agent performance
are outside the measurement. Future summary and paging designs should retain
direct access to each complete, validated receipt.

## Combined verification corpus

Build bin/atlas (bin/atlas.exe on Windows), install the pinned dependencies once,
then run `pnpm bench`. Version 2 generates 24 deterministic Git repositories with
fixed author dates and SHA-1 format, measures real merge-tree/path-diff operations,
and calls the real CLI. It writes docs/evidence/benchmark-latest.json (ignored).
Choose --output FILE.json to retain a named report. No model/API credentials are
needed. Re-running replaces that local report; use distinct names to retain runs.

```sh
pnpm bench
node benchmarks/run.mjs --repetitions 3 --output docs/evidence/benchmark-repeat.json
node benchmarks/run.mjs --cases rename-field,independent-features,textual-conflict,individual-branch-error,unsupported-configuration --output docs/evidence/benchmark-smoke.json
```

Twenty original cross-file fixtures cover ten contract breaks and ten compatible
controls. New fixtures cover independent features, a true textual conflict, an
already-broken individual branch and noCheck configuration. Labels/expected
outcomes and exact source bytes are in benchmarks/fixtures.mjs. Corpus, selection,
binary and analyzer hashes plus immutable input/base/tree OIDs bind every run.
The compiler oracle uses a fresh strict TypeScript program over generated files
and pinned standard libraries; it ignores tsconfig intentionally and never executes
repository code. It confirms baseline/branch/candidate diagnostic expectations,
but is not a verification receipt or independent language implementation.

Git-only blocks textual merge failure. File-overlap intersects actual NUL-delimited
Git diffs (no rename detection), including same-file warnings in the textual case.
ATLAS static records classifications/unknowns and process exit codes. Without
execution consent, real verify calls produce NOT_VERIFIED (textual conflict FAIL).
The oracle is never substituted for a successful integration gate.

## Actual container comparison

The verifier image must already be built locally and reviewed. Set its immutable
image ID explicitly; there are no pulls, host-execution fallbacks or network-enabled
checks. Only generated benchmark code is checked. The runner approves the generated
one-check policy in each disposable fixture, invokes actual verify and retains its
complete receipt, logs, policy/image/profile/manifest hashes and check results.

```sh
ATLAS_BENCH_TEST_IMAGE=sha256:YOUR_APPROVED_LOCAL_IMAGE_ID node benchmarks/run.mjs --output docs/evidence/benchmark-verified.json
```

PowerShell: assign `$env:ATLAS_BENCH_TEST_IMAGE` to that exact sha256 ID, then run
the same Node command. This environment variable is explicit execution consent.
The supported fixture image/layout is built by scripts/verifier.Dockerfile; see
README for its safe build/approval procedure. A claimed PASS must include the
expected tree, inputs, image and complete exact-command check evidence. Missing
Docker/checks remain NOT_VERIFIED and make image-enabled expectations fail; raw
partial/completed outcomes remain in the report with a nonzero harness exit.
No test is silently rerun or deadline relaxed.

The broken branch is excluded from combination-attribution metrics even when its
candidate check fails. The unsupported config can pass the declared compiler
command while the overall gate stays NOT_VERIFIED. Textual conflict checks are
not executed. These are expected negative controls, not successful verification.

## Metrics and limits

Reports include actual command/exit/duration records, independent oracle
compiler diagnostics, measured paths, full receipts and per-fixture expectations.
Gate and required-check status counts are separate. Confusion tables distinguish
contract-only cases from all labeled conflicts, show excluded negative controls,
and retain unknown-positive/negative abstentions. Recall includes abstained
positives in its denominator; precision is null when nothing was predicted.
No unknown becomes a PASS or an invisible exclusion.

Repeated latency samples cover Git, path overlap and static preflight; verification
runs once per fixture and retains its own observed duration. Nearest-rank p50/p95
include process startup. These are uncontrolled descriptive timings on the
recorded platform/CPU, not a performance advantage or statistical confidence
interval. Do not compare timings across platforms as controlled measurements.
OpenCrawl, real-agent productivity/cost, stochastic seeds and recovery efficiency
are explicitly NOT_RUN/NOT_MEASURED. No benefit is inferred from their absence.

Historical v1 twenty-case evidence remains docs/evidence/benchmark.json. Current
v2 source checks use benchmark-static-smoke.json and benchmark-verified-v2.json;
source-specific package reports are linked from the branch PR/session manifest.
The recorded v2 Windows run completed all 24 expected outcomes: gate PASS=11,
FAIL=12, NOT_VERIFIED=1; required checks PASS=12, FAIL=11, NOT_VERIFIED=1. The
extra passing check belongs to unsupported analysis and does not authorize landing.
All ten labeled cross-file contract breaks were detected; eleven compatible
controls passed. Git/path baselines identified the one textual conflict. The
invalid-baseline and unsupported cases are separately labeled, not silently scored.
These figures describe this deliberately designed corpus only.
Scratch repositories are direct nonsymlink children of the selected temporary
root and are removed on normal/error completion. Forced termination can leave a
generated scratch directory; inspect its ownership before manual removal. Partial
reports remain marked incomplete. Runtime archives include the harness and guide.

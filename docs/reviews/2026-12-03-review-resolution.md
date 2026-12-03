# Review finding resolution

This is the current disposition of all 15 findings from Claude's PR #11
(9fbdee1), after the user's request to resolve the remaining fixes. It supersedes
the historical assessment in [the compatibility review](2026-12-03-claude-pr11.md).
It is a source-level resolution record, not an independent approval, security
certification, claim of passing current CI, or authorization to merge #11.

The integrated baseline is master 60c2914. Later ledger and adapter fixes are
stacked in #21/#22 and are not yet in master. Do not cherry-pick #11 wholesale:
several proposed implementations target replaced code or weaken current behavior.

| ID | Original finding | Current disposition | Implementation and evidence |
|---|---|---|---|
| 1 | Nondeterministic graph edges | Superseded and addressed | `internal/graph/projector.go` sorts snapshots/symbol keys and uses exact analyzer identities; projector tests and `api-session.json` cover current projections. No arbitrary first-match target is restored. |
| 2 | Writable Docker source mount | Superseded and addressed | `internal/verification/container.go` streams a manifest-bound bundle into private tmpfs, without a host workspace bind mount. Real container tests cover source integrity and isolation. |
| 3 | Verification worker panic | Fixed | `internal/api/jobs.go` catches worker panic, cancels its context and exposes a private failed job without a returned receipt. `failure_test.go` checks recovery and cancellation; lifecycle stubs are not execution proof. |
| 4 | MCP malformed JSON crash | Fixed | `adapters/mcp/command.mjs` requires object JSON and emits private structured errors. Actual CLI/stdio smoke exercises process failure and subsequent recovery. |
| 5 | MCP branch traversal | Input hardened; traversal exploit not reproduced | Dot/empty components are rejected early; `gitops.Ref` also applies authoritative Git ref validation and commit resolution. Existing negative MCP cases remain. |
| 6 | API scan/iteration errors | Fixed with stricter behavior | `internal/api/query.go` discards partial results on Scan, iteration and malformed JSON failures. It does not continue with a partial HTTP 200 response. Real SQLite/HTTP regression tests cover this. |
| 7 | Hash marshal failure | Fixed without generic panic | `ledger.HashChecked` returns a private error; invalid Hash results cannot authorize policy approval or landing. Facts validate raw stored JSON and roll back whole batches. Ledger invariant tests include unsupported values, cyclic/custom marshalers and private errors. |
| 8 | Prune removes receipt inputs | Fixed for current schema | `json_each($.report.input_shas)` retains actual input snapshots in addition to base/tree facts. Current receipt, legacy/NULL and rollback cases are in `internal/ledger/invariants_test.go`. |
| 9 | Repeated Windows device regex compilation | Fixed | `internal/gitops/git.go` compiles the device pattern once. Portable-path and object-only snapshot tests cover negative/positive names; no quantified speed claim is made. |
| 10 | Repeated API branch regex compilation | Fixed | `internal/api/jobs.go` compiles the unchanged branch pattern once. Request-boundary tests and authoritative Git validation remain. |
| 11 | Legacy board client double close | Removed with obsolete sessions | Deprecated compatibility callbacks make no network requests and return no caller payload. Real request-counter tests reproduce prior traffic and prove refusal; supported context/board CLI workflows retain their consent gates. |
| 12 | Optional query property | Rejected as a false positive | A declared optional property may be explicitly supplied. The actual-client positive test covers omitted/empty `required`; incompatible schemas are still rejected. Production mapping was not weakened or changed. |
| 13 | Two intent clock samples | Fixed | Intent uses one instant; lease samples once after write serialization and reuses it for expiry, rollback fencing and audit. Changing-clock tests cover both. |
| 14 | Weak receipt tampering test | Fixed | `TestReceiptTampering` now uses an otherwise valid synthetic gate fixture, rejects altered/empty/uppercase digests, and proves an untampered control lands. This is distinct from container execution proof. |
| 15 | Marshal/Valid test tautology | Removed | The tautology was replaced by the meaningful tampering/positive-control assertions above. |

Additional confirmed findings during closure:

- Claim query/Scan failure was treated as no claim and allowed intent publication.
  The service now returns a private typed error, rolls back and preserves history;
  the CLI returns environment exit 4. Missing-table and corrupt-expiry tests also
  prove recovery. An old packaged binary passed positive controls, then wrongly
  returned exit 0 after the table was removed; the native CLI regression catches it.
- Portable snapshot/import checks missed superscript device aliases and some
  filename bytes. Both guards now reject the documented aliases, including stems
  with spaces before extensions. Git snapshots additionally reject control/DEL
  characters and invalid UTF-8. Ordinary Unicode, spaces and non-device names
  remain supported. Git-object fixtures never create reserved host files. The
  importer retains its earlier stricter COM0/LPT0 rejection.

Exact current-source commands/results and source fingerprints are recorded in
`docs/evidence/review-closure-session.json` after execution. Native package
evidence is recorded separately. Earlier evidence remains tied to its source;
new local results do not replace current GitHub CI or independent review. No
paid model/provider operation, default-branch merge or deployment is implied.

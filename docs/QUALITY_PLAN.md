# ATLAS quality plan

Reviewed 2026-12-13 and updated 2026-12-16. The next public milestone should be a **corrective beta**
with the retention and receipt fixes, followed by a measured first-run trial.
The shortest useful path for a developer is to see a Git-clean failure, identify
the caller, repair it, verify the exact pair and understand why staging is
allowed or blocked.

## What is available

| Surface | Evidence | What to tell users |
| --- | --- | --- |
| [Public beta.4](https://github.com/DevChiniwala/atlas/releases/tag/v0.1.0-beta.4) | Release source `619f3e4`, [native and provenance checks](RELEASE_AUDIT.md) | **Avoid `atlas prune`, even with `--dry-run`.** This release predates the retention and receipt fixes. Preserve the ledger. If its integrity is in doubt, verify again with corrected source before staging. |
| [Public website](https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site) | Site 8 from `b75064f` and website revision `c338a1b`. [Browser](evidence/site8-hosted.json) and [100 assets](evidence/site8-integrity.json) | The terminal simulation and public fixture are available. The published files still link beta.4. The hosted dashboard never needs a repository token. |
| Protected source | [#52](https://github.com/DevChiniwala/atlas/pull/52) and [#53](https://github.com/DevChiniwala/atlas/pull/53) | Build from source for preview-first cleanup, exact receipt identity, concise reports and faster Git reads. A source merge leaves downloaded binaries and hosted files unchanged. |
| Dashboard in [#54](https://github.com/DevChiniwala/atlas/pull/54) | [Local test record](evidence/quality-ui-local.json) and [CI](evidence/pr54-ci-verified.json) | Inspect two committed branches, carry them into a review, approve one run, inspect its receipt, or follow an earlier contract to its evidence. The CLI still owns staging. |

### Local dashboard

[Open the local dashboard](LOCAL_DASHBOARD.md) for receipt filters, branch
inspection and a guided first run. The [local dashboard checks](evidence/dashboard-local.json)
separate the sample UI, mocked responses and the actual loopback API.
Preflight never executes policy commands. Verification needs an explicit decision.

### First-run evidence in source

A [clean Windows checkout](evidence/pr55-clean-install.json) used the
same tree as [PR #55](evidence/pr55-ci-verified.json). The [compact report](evidence/demo-short.txt)
and [setup walkthrough](evidence/policy-setup.json) explain policy approval
by digest. The server now checks the prepared inputs against its own
admission snapshot. The browser's last review is still a separate read.

## Review coverage

The inventory at `fc3546c` contains 1,064 tracked files. Of those, 732 are
under docs and 401 are evidence files. The review followed execution paths,
failure cases and release evidence across the repository. It did not manually
inspect every generated file or establish that every integration works live.

| Area | Finding and action |
| --- | --- |
| [CLI](../cmd/atlas), [Git](../internal/gitops), [ledger](../internal/ledger) | Fixed immediate cleanup on a preview request and preserved landing history. Batched immutable reads retain size and object checks. In the [128-path fixture](BENCHMARKS.md#snapshot-reader) the same normalized report took a median 6.179 s versus 28.970 s across three runs per revision on one Windows host. Continue measuring larger and binary-heavy inputs before generalizing. |
| [Verification](../internal/verification), [stored receipts](../internal/receipt), [graph](../internal/graph) | A mismatched storage key could select the wrong receipt. A damaged row could appear in summaries or coverage. The [regression record](evidence/receipt-regressions.json) includes failures and positive controls. A digest cannot authenticate the writer. Keep policy, target, manifest and atomic ref checks separate. |
| [TypeScript](../analyzers/typescript), [dependencies](../internal/dependencies), [benchmarks](../benchmarks) | The 24 cases are synthetic. A narrower compiler program, unsupported configuration or missing dependencies can leave evidence incomplete. Preserve UNKNOWN and count abstentions separately in every comparison. |
| [Coordination](../internal/coordination), [agents](../internal/agents), [MCP and OpenCrawl](../adapters) | Claims and observed sessions provide local advice. An expired claim is no longer counted as active. Real provider interoperability still needs a consented trial. A board acknowledgment must have no effect on landing. |
| [HTTP](../internal/api), [browser workspace](../web/app/dashboard), [protocol](../pkg/protocol) | The dashboard now pauses periodic ledger and graph reads when hidden and keeps the job ID for recovery. It detects changed inputs before and after submission. The server resolves the names before acknowledging the job and refuses changed inputs at preparation. See the earlier browser-to-server gap below. |
| [Website](../web/app), [release scripts](../scripts), [CI](../.github/workflows) | The old current-site record referred to version 7. The newer deployment and the GitHub package are different revisions. Use separate version-specific smoke checks and preserve each result with its source. |

## Priorities and acceptance tests

Effort estimates cover engineering and testing by one maintainer. They exclude
review latency, external approvals and waiting for a trial. The numerical
targets below are proposed acceptance tests. We have no trial outcomes yet.

### P0 · Give users the corrected build

**Release owner · 1–2 engineering days.** Keep the warning visible in source,
the download guide and release notes. Prepare a new immutable prerelease from
a reviewed master commit. Follow the [runbook](BETA_RELEASE_RUNBOOK.md).
Do not replace beta.4 files. Keep production signup disabled.

1. From a clean clone, build and run the default no-image demo. Require the two
   different classifications and two NOT_VERIFIED results. On a real approved
   Linux image, check both branches individually, the combined failure and the
   compatible staging control. Verify a failed receipt cannot move the ref.
2. [All five native targets](evidence/pr55-native-verified.json) passed the
   beta.4-to-source rehearsal on the PR #55 tree. Separate schema 1–3
   tests cover preservation, rollback and retry. Repeat the
   [archive checks](BETA_RELEASE_RUNBOOK.md#rehearse-an-upgrade-from-beta4)
   for the actual replacement release.
3. Check each of the five native downloads, the tag and source, checksums,
   attestations, SBOM, notices and actual CLI versions. Preserve the current
   download links until those checks succeed. Publish only with release approval.
4. For a separately approved website update, rebuild from the same reviewed
   revision, verify the static asset manifest, and check both themes, the
   demo, mobile navigation, headers, dashboard isolation and all download links.
   If a check fails, keep or restore the last verified site and label the failed
   attempt. A successful CI run alone cannot establish a public deployment.

### P1 · Make the first verified change easy to finish

**Product · five voluntary trials.** The opt-in text demo and
[read-only setup command](PROTOCOL.md#diagnose-and-approve-a-policy) are
implemented. Collect first-run evidence before expanding setup options.

Give each participant a clean installation and the auth fixture. Ask them to
identify the changed field and caller, explain the blocked result, then find the
compatible receipt. Repeat on an unrelated branch pair and record where they
need help. Use only opt-in notes and elapsed times. Target at least four of five
finishing unaided within ten minutes after prerequisites, and all five correctly
distinguishing static success from a verified PASS. Publish counts and misses.
If policy setup dominates, address that before adding providers or languages.

### P1 · Close the gap between browser review and server admission

**Core and protocol · 2–3 days.** [Admission tests](evidence/job-inputs-local.json)
cover either ref moving after submission, an unavailable input, policy
replacement, cancellation, restart and duplicate requests. Preparation
compares the admitted ordered heads and parsed policy. A mismatch produces
a failed job with zero receipts, without touching refs.

A change can still occur between the browser's final read and the server's
first resolution. Add an opt-in versioned request carrying the expected
heads, tree and policy digest. Keep v1 available. Exercise a deterministic
change *before* admission, require zero check starts and show a distinct
stale-selection result. Preserve independent landing checks.

### P1 · Keep long histories responsive

**API and dashboard · 3–5 days.** In the [measured case](BENCHMARKS.md#dashboard-read-cost)
with 100 synthetic receipts and 16 KiB logs, a single state response contained
2,383,702 bytes and a graph response 271,681 bytes. The state projection repeats
receipt content in event payloads. Browser pagination makes rendered controls
manageable but leaves those bytes on the wire.

Design an opt-in summary projection with event metadata, receipt IDs, verdicts
and stable cursors. Fetch validated details only on selection. Scope graph reads
by selected changeset and preserve links across windows. Keep existing v1
responses and the private loopback boundary. Require a first summary below
128 KiB on the same 100-record fixture, zero logs in its body, no lost or
duplicated rows while new events arrive and identical full receipts on demand.
Measure 1, 100 and 1,000 records, allocations, p50/p95, keyboard navigation and
reconnect behavior. Keep an explicit incomplete state on query failures.

### P2 · Prove the graph predicts useful conflicts

**Analyzer and coordination · 4–7 days.** Collect consented, minimized examples
from at least three TypeScript projects. Pair each break with a compatible
control. Prioritize re-exports across packages, generic overloads, route and
schema evolution, project references, alias changes and stale claims. Vary
branch order and include a previously failing branch. Track the offending
symbol and caller, affected active session, stale decision and covering receipt.

Report false alarms, missed breaks, UNKNOWN frequency, correct stale-decision
invalidations, unnecessary invalidations and time to identify the owner. Keep
the existing labeled cases green. Any new false PASS blocks expanding the
supported language claim. A useful next UI experiment is a receipt comparison
that shows which diagnostic disappeared after repair and whether the policy or
input commits changed. Prototype it only with version-matched evidence.

### P2 · Validate optional integrations without collecting sessions

**Integrations owner · 2–4 days after consent.** Keep Claude and Codex working
in separate temporary worktrees. Confirm the actual installed client versions,
metadata shape, install/uninstall preservation, duplicate handling and recovery
on exit. For OpenCrawl, use a designated test workspace with a narrow query.
Verify discovery, authorization loss, partial results and ambiguous delivery.
Never retry an uncertain write automatically. Record only redacted outcome
metadata. Stop before model calls, remote history access or board writes unless
each is authorized. Core preflight must continue offline.

## What to defer

Keep the existing local trust model for this beta. Revisit cross-machine
identity and PostgreSQL when two developers need to enforce the same landing
decision from different machines. Add a second language only after the
unsupported-case log identifies a recurring contract family. Keep benchmark
claims scoped to fixtures until real users provide evidence. Enable a hosted
waitlist only with a retention owner, abuse controls, deletion procedure and
tested delivery.

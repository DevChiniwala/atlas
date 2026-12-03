# Release acceptance audit

Audited 2026-11-28 against feature source 0d09c47932e76d0152ea41da04bbd448b003209f
and the current benchmark follow-up. Integrated master is still 4e98c4b; PRs
#12–#15 are unmerged. This table describes the feature stack, not shipped master.
Historical audit prose is preserved in
[the prior checkpoint](handoffs/2026-11-28-pre-release-benchmark-audit.md).
No release candidate is declared ready. LOCAL means checked locally; PARTIAL
means a material portion is incomplete; BLOCKED means an external gate is absent.

| Section 20 criterion | Current evidence and remaining requirement | State |
|---|---|---|
| Clone/build documented commands | Clean-head packages/provenance and native Windows/WSL extraction in reconcile-session.json and PR #15; current package checks accompany this batch. Private clone requires repository access. | LOCAL |
| Doctor accurately reports prerequisites | cmd/atlas/commands.go doctor implementation and native package doctor checks; executable/analyzer availability does not claim provider authentication. | LOCAL |
| Offline preflight without keys | Auth-contract demos, extracted package checks, benchmark generated repos; installed dependencies required once. | LOCAL |
| Git-clean semantic conflict evidence | Ten contract fixtures, actual compiler diagnostics and candidate Docker FAIL receipts; raw benchmark-v2 results. | LOCAL |
| Compatible candidate checks pass | Eleven compatible benchmark cases plus original control; actual image-enabled receipts, not static safety claims. | LOCAL |
| Textual conflict cannot auto-land | verification/landing tests and benchmark textual fixture; Git conflict has no usable combined check result. | LOCAL |
| Every required check on exact candidate | Manifest/profile/tree/image/policy receipts; container isolation, tampering, timeout and missing-runner tests. UNKNOWN never authorizes integration. | LOCAL |
| Branch/target/policy changes reject stale receipts | TestLandingFencesAndCAS and real stale/changed-policy demos; no board/context override. | LOCAL |
| Expected-old staging ref CAS | verification.Land update-ref transaction verifies both inputs and target; concurrent/stale tests. | LOCAL |
| No implicit protected-main edits/push | Target restrictions and symbolic/worktree target refusal; current feature work only pushes codex branches. Server-side branch protection is not configured by ATLAS. | LOCAL |
| Opt-in adapters preserve configuration | Repo-local Claude dry-run/merge/uninstall and fake Codex subprocess tests; Codex is a process adapter, no invented hook installation. Real model runs unverified. | PARTIAL |
| Offline OpenCrawl mock and honest real status | Context, publication and read-only reconciliation CLI/mock suites; real authenticated endpoint/ACL behavior unverified. | LOCAL (mock) |
| No default sensitive history transmission | Metadata-only adapters; explicit hash/scope/visibility opt-ins; token ingress/response tests. No live provider calls in this audit. | LOCAL |
| Truthful mobile/desktop website/dashboard | Static export, 12 Go-server browser checks and nine a11y smoke checks; hosted authenticated visual QA unverified, owner-only preview remains older fa97894. | PARTIAL |
| Core/adversarial current-source CI published | Last integrated PR #10 CI passed; #15 run 46051869388 started zero jobs due to billing/spending. Local native evidence cannot replace current three-host CI/review. | BLOCKED |
| Reproducible raw benchmarks without fake claims | v2 measures Git/path baselines, compiler oracles, static decisions and opt-in actual receipts; unknowns/invalid baselines and omitted experiments explicit. Full results/commands: benchmark-session.json. | LOCAL |
| Retained licenses/notices | Pinned 237-component inventory, package audit and missing-notice refusal tests. No new dependency or copied upstream implementation in benchmark follow-up. | LOCAL |
| README/status/handoff match implementation | Current canonical audit replaces stale board/CI claims; history remains separate. Exact changed files, commands and hashes in benchmark-session.json. | LOCAL |

LOCAL is not certification across all platforms or arbitrary code. Current full
local Go/Node/browser counts are in each session manifest, never inferred from
an earlier master run. Live provider testing needs separately authorized quota;
real OpenCrawl needs endpoint/auth details and explicit operation consent. No
billing, repository-protection, public audience, signing or deployment change is
implied. macOS/ARM current-source runtime validation remains unavailable while
CI is blocked. Copilot review quota is exhausted; no independent approval claimed.

The benchmark does not establish real-agent productivity, production precision,
OpenCrawl effectiveness, field reliability or a performance advantage. Follow the
[benchmark guide](BENCHMARKS.md) to reproduce observations and their limitations.

Next: restore current matrix/review, integrate the stack in order, review/adapt
Claude's separate #11 without overwriting its work, then repeat clean-checkout
release checks. Keep publication/signing and live-provider operations explicit.

Additional local hardening to complete before a release candidate: policy Load
currently calls os.ReadFile before enforcing its 64 KiB limit. A repository-owned
oversized/special/symlinked policy needs a bounded regular-file reader and
cross-platform adversarial tests. Policy hash/approval and container gates remain
enforced, but this read-resource/path boundary is not marked hardened by this
audit. Address it as the next local slice; no hostile-repository certification is
claimed by the current passing fixtures.

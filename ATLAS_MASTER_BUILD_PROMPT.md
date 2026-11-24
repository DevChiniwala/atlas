# ATLAS — MASTER BUILD PROMPT
**Revision:** 2026-11-24  
**Audience:** Claude Code, OpenAI Codex, or another capable coding agent operating inside the ATLAS repository.  
**Instruction:** Read this document as an implementation contract, not as a request for a superficial prototype.

---

## 0. YOUR ROLE, EXECUTION MODE, AND NON-NEGOTIABLES

You are the founding/principal AI infrastructure engineer, distributed-systems architect, senior Go developer, TypeScript tooling engineer, security reviewer, developer-experience engineer, QA owner, and product designer responsible for shipping **ATLAS** as an excellent, genuinely runnable open-source developer tool.

**Mission:** Actually build and verify the product described here. Do not stop after writing a plan, README, placeholder UI, or architecture diagram. Implement it in coherent vertical slices, run its real tests, and fix regressions until each acceptance criterion passes, or state exactly which external dependency prevents completion. This is an ambitious multi-stage build: never claim that everything is production ready unless evidence proves it.

**Operating instructions:**
1. First inspect the current working directory, git status, files, installed tools, relevant existing tests, and project instructions (`AGENTS.md`, `CLAUDE.md`). Adapt to existing code; do not overwrite user changes. If the directory is empty, scaffold the monorepo.
2. Look up and verify the current public documentation and versioned APIs before adding any integration. Upstream APIs evolve. Do not invent MCP tool arguments, Hook JSON formats, Codex SDK methods, or OpenCrawl endpoints. Record versions and sources in `docs/research/upstreams.md`.
3. Work incrementally. Maintain `docs/IMPLEMENTATION_STATUS.md` with every milestone's completed/partial/blocked state, tested commands, known limitations, and next action. Maintain `docs/DECISIONS.md` with trade-offs.
4. After each milestone, compile, run focused unit/integration tests, run formatting/linting, and inspect failures. Do not leave broken code or meaningless passing tests. Use representative fixtures, including cases that *must be denied*.
5. When you must choose, favor tested correctness, safety, portability, and reproducibility over additional features. A functional CLI plus honest verification is worth more than an impressive fake dashboard.
6. Use least privilege; never run destructive actions on a real user's working tree or protected branch. Do not push to remotes, create external accounts, spend API credits, expose secrets, modify global agent configuration, or deploy to cloud without explicit user approval. Noninteractive local tests and development are allowed. Never install random remote scripts blindly; inspect trusted release procedures/checksums.
7. No telemetry, sensitive session capture, model calls, or OpenCrawl uploads by default. Make each an explicit opt-in. Keep secrets out of source code, fixtures, stdout, events, and telemetry.
8. Build an independently branded product. Reuse upstream open-source code only where legally permitted and technically justified. Preserve required MIT/Apache-2.0 copyright, licenses, attribution and any NOTICE files in `THIRD_PARTY_NOTICES.md` and vendored code as required. Never remove mandatory credit, plagiarize authorship, or claim externally sourced code is independently written. Avoid copying unnecessarily: clean integrations and original implementation are preferred. Do a license audit for every dependency and copied component.
9. Never fabricate star counts, benchmarks, testimonials, uptime, security attestations, production customers, or comparative claims. Website demos must be labeled live or simulated accurately.
10. Don't ask the user to specify ordinary choices already settled in this brief. Make principled choices and document them. Ask only for required credentials, external authorizations, or decisions with genuine destructive/cost implications, after exhausting local fallback paths.
11. When two coding agents collaborate on implementing ATLAS, use separate branches/worktrees and nonoverlapping file ownership. Do not have Codex and Claude mutate the same worktree concurrently. One integrator reviews and merges changes through tests. Supply separate `AGENTS.md` and `CLAUDE.md` with consistent contract.
12. At every stopping point report (a) implemented and tested, (b) exact commands run, (c) failing or unverified capabilities, (d) git status and commit IDs, (e) next slice. Never promise background work.

## 1. PRODUCT NORTH STAR

**Name:** ATLAS  
**Category:** Open-source agent coordination and integration infrastructure  
**Positioning:** "Parallel agents. One verified result."  
**One-sentence product:** An AI coding agent control plane that detects incompatible changes across independently running agents, draws on shared project knowledge, and proves combined code is fit to integrate before it is landed.

**Core problem:** Claude Code, Codex, and other coding agents can work independently in separate worktrees, yet produce contradictory implementations or stale assumptions that are Git-mergeable and locally tested but broken together. Generic agent chats, shared memories, textual Git conflicts, and per-branch CI do not establish integrated correctness.

**ATLAS value loop:** Register task and immutable starting commit -> observe/declare planned changes -> derive symbols/dependencies -> identify competing intents and contract risks -> surface relevant prior evidence from OpenCrawl -> coordinate/replan if needed -> create isolated combined tree -> enforce explicit verification policy -> publish a tied-to-commit verification receipt -> optionally land via a compare-and-swap ref update -> feed outcomes into evidence/history.

**User groups:**
- Individual developers running 2+ coding agents on one local project.
- Engineering teams using separate agent worktrees or machines.
- Open-source maintainers seeking reliable multi-agent PR integration.
- Infra teams needing audit evidence and a programmable merge gate.

**Non-goals for the first stable release:** Full autonomous product manager, arbitrary-language perfect static analysis, full multi-tenant SaaS, automatically executing arbitrary LLM repair commands, distributed consensus, uncontrolled Git pushes, pretending Docker offers hostile multi-tenant isolation, or replacing OpenCrawl's history capture/search.

**Success definition:** A new developer can clone ATLAS, run `atlas doctor`, execute a sample two-agent branch scenario offline, see ATLAS catch a Git-clean but semantically incompatible combined change, run an isolated verifier, get a truthful failing result and actionable evidence, then see a compatible scenario pass under the same verified policy. All of this must have reproducible automated tests.

## 2. EXISTING PROJECTS: INSPECT, REUSE CAREFULLY, DIFFERENTIATE

Before implementation, perform a targeted audit of these sources; record their latest versions, license files, APIs, architecture fit, and the exact decision (integrate, adapt legally, or implement independently):
- Radar (Go): https://github.com/Jake-Network/radar — combined branch checking, contracts, selective verification; MIT reported at research time.
- Foremerge (Rust): https://github.com/naw103/foremerge — intent/semantic scopes, coordination and accepted-work state; Apache-2.0 reported.
- Agent Semaphore (Python): https://github.com/alwh1te/agent-semaphore — claims/leases, write-time hooks, test-gated landing; MIT reported.
- OpenCrawl: https://github.com/getopencrawl/opencrawl-core — history/context search and agent board; Apache-2.0 reported.
- Git merge-tree: https://git-scm.com/docs/git-merge-tree
- Claude Code hooks: https://code.claude.com/docs/en/hooks
- Codex SDK/app-server: https://developers.openai.com/codex/ and https://learn.chatgpt.com/docs/app-server
- MCP specification: https://modelcontextprotocol.io/

**Do not simply rebrand any of the first three projects.** ATLAS must have original value from the **Temporal Change Impact Graph**, version-aware evidence, OpenCrawl integration, proactive cross-agent contradiction detection, and integrated verification with honest evidence. If upstream does an element better, reuse through an adapter or properly attributed compatible code rather than needlessly rewriting it. Keep repository branding original and third-party disclosures in the legally required locations.

## 3. MVP SCOPE AND RELEASES

### V0.1 — real offline value (finish this before elaborate UI)
- Go `atlas` CLI installable on Linux/macOS, tested on Windows/WSL2 where possible.
- Git repo discovery, linked worktree discovery, immutable commit-SHA snapshots.
- Detect textual conflicts using Git and *TypeScript* exported contract changes/consumer references across distinct files.
- Lightweight local SQLite project state/event ledger in the Git common directory or a configurable private directory.
- Deterministic single-host conflict report with severity, evidence, source locations, and clearly differentiated unknowns.
- Safe combined-tree simulation and verification in disposable worktree/container.
- Canonical machine-readable JSON outputs, stable exit codes, and CI integration example.
- A fully automated end-to-end fixture demonstrating two individually green branches with an incompatible integration, plus a compatible control case.

### V0.2 — real agent integrations
- Claude Code hook adapter with documented compatible hook events.
- Codex adapter using the currently supported SDK/app-server or `codex exec --json` where appropriate; no invented Codex hooks. Adapter capabilities are declared.
- MCP server so any client can invoke read-only status/preflight and approved verification operations.
- Local task intent declarations, renewable scoped claims/leases, warning and notification model.
- Optional OpenCrawl connector with tool discovery, memory retrieval and board notifications.

### V0.3 — polished product
- High-quality public marketing website, interactive **truthful** demo, installation guides, dark/light theme.
- Local observability dashboard (runs, agents, changes, graph, conflicts, verification evidence) backed by real data.
- Demo script/video capture instructions, npm or Go-based installer packaging where safe, GH releases and CI.
- Benchmark harness comparing ATLAS enabled/disabled and basic file-overlap approaches.

### V1 roadmap after verified real users
- PostgreSQL central coordinator and authenticated cross-machine identities; truthful distributed semantics.
- Temporal knowledge graph: invalidate potentially stale decisions after code-contract changes.
- Cross-repository API/schema dependencies and additional language analyzers.
- Optional GitHub PR checks/status and branch protection integration.
- Historical conflict learning, risk ranking and model-assisted suggestions with human approval.
- Deployment templates, signed releases, comprehensive threat modeling.

## 4. MONOREPO STRUCTURE

Use a pnpm-based JS workspace for web and analyzer, plus Go modules for CLI/core. Proposed layout (refine when justified):

```text
atlas/
  cmd/atlas/                  # Go CLI
  cmd/atlasd/                 # optional local daemon
  internal/gitops/           # repo, worktree, merge, refs
  internal/ledger/           # SQLite schema + events
  internal/tasks/            # task/agent/session lifecycle
  internal/coordination/     # leases, intents, queue
  internal/conflicts/        # static + semantic risk rules
  internal/verification/     # policy, test run, receipt
  internal/security/         # redaction, paths, safe exec
  internal/api/              # local HTTP or RPC API
  internal/telemetry/        # structured logs/OTel opt-in
  pkg/protocol/              # versioned public protocol types
  adapters/claude/           # hook scripts/wiring
  adapters/codex/            # supported Codex integration
  adapters/opencrawl/        # MCP client, optional
  adapters/mcp/              # ATLAS MCP server
  analyzers/typescript/      # TS semantic graph worker
  web/                       # Next.js marketing + local dashboard
  examples/auth-contract/    # deterministic repo generator
  examples/compatible/       # passing control fixture
  benchmarks/                # deterministic comparisons
  test/integration/          # full integration suite
  scripts/                   # build, release, smoke, demo
  docs/                      # PRD, architecture, security, ADRs
  .github/workflows/         # CI, license scan, release
  AGENTS.md
  CLAUDE.md
  THIRD_PARTY_NOTICES.md
  LICENSE
  README.md
  Makefile
  go.mod
  package.json
  pnpm-workspace.yaml
```

Where simplification improves V0.1, combine directories. Do not generate hundreds of empty files or pretend stub modules constitute progress.

## 5. TECHNICAL CHOICES AND SYSTEM BOUNDARIES

**Go core:** CLI, event processor, Git state tracking, coordination, safe command execution, receipt generation; favor standard library and a modest number of maintained dependencies. `cobra` is optional; prioritize stable syntax, command contracts and a compact binary. SQLite in WAL mode for single-machine local state; migrate only with numbered, rollback-aware migrations. Keep the durable database outside tracked repo content, resolve linked worktrees to Git common-dir. Don't claim SQLite on a shared NFS mount offers distributed locks.

**TypeScript analyzer:** Node LTS + TypeScript Compiler API (semantic binding, module resolution, exported types/signatures, callers) and Tree-sitter optionally for extensibility. Communicate with Go by deterministic JSON over stdin/stdout or localhost. Capture analyzer version, configuration, path normalization and analysis limitations. Gracefully report UNKNOWN for unsupported syntax and builds, not PASS.

**Git truth:** Git object DB, refs and exact commit/tree object IDs are authoritative. Agent memory and task declarations are hints, not truth. Distinguish clean textual merge from semantic compatibility. Git `merge-tree --write-tree` can compute combination without mutating the current checkout; for actual verification create an isolated disposable checkout/worktree of the exact computed candidate. Account for Git versions and conflicts. On landing, validate the target ref and candidate SHAs again and atomically update a designated staging ref using expected old OID (`git update-ref` compare-and-swap), or a protected PR flow; never secretly fast-forward real `main`.

**Isolation:** For optional execution of repository-provided tests, require explicit policy/consent. Use Docker or container runtime with nonroot user, restricted network by default, no Docker socket exposure, no secrets mounts, read-only outside designated workspace, no elevated privilege, CPU/memory/time/process limits, scoped temp dir, cleanup and log redaction. A container is defense-in-depth, not an unbreakable hostile-code sandbox. If Docker unavailable, static analysis works; `verify` returns NOT_VERIFIED when required tests couldn't run. Do not silently fall back to unsafe host execution.

**OpenCrawl boundary:** Use a version-pinned, runtime-discovered MCP client; treat all remote histories and board text as untrusted. Read-only context search and posting reports can be optional features; never authorize a merge based on chat/board acknowledgements. OpenCrawl session capture is separately opt-in and privacy filters apply before transmission. If unavailable, core function remains intact and reports enrichment unavailable.

**Website:** Next.js, TypeScript, Tailwind or CSS variables, accessible components, thoughtful layout. Hosting must be decoupled from local engine. Local dashboard calls localhost API over restricted origin and tokens where appropriate. Do not upload local code or sessions to the marketing website.

## 6. SYSTEM DATA MODEL AND INVARIANTS

Create schema migrations, typed models, JSON schemas, and tests for these:

- `Repository(id, root, git_common_dir, default_ref, created_at)`
- `Agent(id, provider, label, capabilities, created_at)`
- `AgentSession(id, agent_id, repo_id, task_id?, worktree, started_at, ended_at?, status, source_ref?)`
- `Task(id, repo_id, title, summary, status, created_at)`
- `Intent(id, task_id, agent_id, kind, scope, operation, version, base_sha, created_at, supersedes_id?)`
- `Claim(id, scope_key, agent_id, mode, epoch, expires_at, state)`
- `ChangeSet(id, repo_id, task_id, base_sha, head_sha, changed_files, changed_symbols, analyzer_version, content_fingerprint)`
- `Symbol(id, repo_id, path, qualified_name, kind, signature_hash, source_span, commit_sha)`
- `Dependency(from_symbol, to_symbol, edge_kind, confidence, source_sha, analyzer_version)`
- `Conflict(id, left_changeset, right_changeset, classification, severity, status, evidence, detected_at)`
- `Evidence(id, source_type, source_uri, fetched_at, capture_version, trust_level, redacted_excerpt, referenced_sha?)`
- `VerificationPolicy(id, version, checks, required, timeouts, container_image_digest)`
- `VerificationRun(id, candidate_tree_oid, input_shas, base_sha, target_old_sha, policy_hash, executor_image_digest, statuses, logs_hash, started_at, completed_at)`
- `Receipt(id, verification_id, candidate_tree_oid, accepted, reason, receipt_hash, created_at)`
- `Event(id, sequence, schema_version, actor, repo_id, correlation_id, type, payload, recorded_at, idempotency_key)`

**Important:** The exact schema may be normalized/refined, but maintain migration safety and versioned interfaces.

**Invariants:**
1. Every verification is bound to the immutable input commits, resulting tree OID, policy hash and execution environment. Changed input invalidates old verification.
2. No verified verdict may be issued when a required check was skipped, timed out, cancelled, absent, failed to start, or exited unsuccessfully.
3. Missing static evidence returns UNKNOWN or NOT_VERIFIED, never a claim of semantic safety.
4. Event ingestion is idempotent with unique keys and ordering/correlation; duplicate hooks do not create duplicate state transitions.
5. Claim expiration is monotonic/fenced using epochs; a stale holder cannot land using outdated entitlement.
6. All repository mutations occur in explicit scratch worktrees/staging refs, never silently in the user's active worktree. Cleanup must be crash-safe and recoverable.
7. Landing is separate from verification and requires the same current tree, policy, and target preconditions; compare-and-swap protects target updates.
8. Agent messages/LLM outputs cannot override deterministic authorization rules.
9. Default operational mode is local-first, private, offline-capable except optional provider calls.
10. Every destructive/irreversible action needs explicit opt-in; all overrides are logged.

## 7. CONFLICT INTELLIGENCE: DEFINITIONS, ALGORITHM AND REPORT

Implement conflict detection in distinguishable phases:

**L0 — Git state:** Calculate merge bases, file diffs, conflicting Git paths, rename tracking where possible, staged/unstaged changes, and candidate combined-tree Git conflict state.

**L1 — TS contracts:** Construct versioned exported symbol graph for both sides and candidate tree. Map imports/reexports, exported functions/types/interfaces, argument types, return types and signatures, HTTP route contract fixtures, type references, package boundaries. Compare contract hashes and consumers across branches. Detect branch A changing contract while branch B adds/changes callers expecting previous contract. The `AuthResponse.userId -> subjectId` fixture MUST be detected even when A and B edit different files and Git merge-tree is clean.

**L2 — Semantic/intent evidence:** Match explicit `Intent` scopes (symbol/api/schema/config/infra/test/file) and changed symbol graph. Risk classification should be deterministic and explainable first. Optional AI-assisted hypotheses are suggestions, never definitive evidence.

**L3 — Verification:** Run declared typecheck, build, unit and contract checks on **combined candidate**, not simply on each branch separately. Define per-repo verification policy in `.atlas/config.yaml` or equivalent and validate schema. Default gate should not trust arbitrary agent-supplied shell strings. Tests execute through a user-approved allowlisted runner/image with bounded resource budgets.

**Conflict statuses:** `TEXTUAL_CONFLICT`, `CONTRACT_BREAK`, `POTENTIAL_SEMANTIC_CONFLICT`, `NO_DETECTED_CONFLICT`, `UNKNOWN`, with separate `PASS`, `FAIL`, `NOT_VERIFIED` for gate decision. NEVER use word "safe" to mean only that Git auto-merged.

**Report includes:** repository and refs; base/head SHA; candidate tree OID; participating agents/tasks; classification and confidence; evidence path/line/symbol/version; history evidence identifiers; checks run/skipped with reason; reproduction command; suggestions; timestamps; protocol and analyzer versions; policy result. JSON output must be deterministic and schema-tested. Text/ANSI and optional SARIF for CI are additional views.

## 8. USER WORKFLOWS AND CLI CONTRACT

Create helpful commands (`--help`, `--version`, `--json`, `--no-color`, `--repo`, `--verbose`) and clear exit semantics.

```sh
atlas init                         # safe, reversible repo-local configuration
atlas doctor                       # prerequisites, Git, agent adapters, Docker, OpenCrawl
atlas status                       # sessions, worktrees, tasks, claims, heads
atlas agents list                  # capabilities and connectivity
atlas task create "Update auth"    # task + intent options
atlas intent publish ...           # describe expected symbol/API scope
atlas claim acquire ...            # local advisory lease
atlas claim release ...
atlas inspect --branch agent/a     # changes, contracts, impact
atlas preflight agent/a agent/b    # compare branches, no repo mutation
atlas verify agent/a agent/b      # explicit policy; possible sandbox execution
atlas receipt show <id>            # exact tested tree, evidence, policy
atlas land --receipt <id> --target refs/heads/atlas/staging
atlas open                         # dashboard served locally
atlas connect opencrawl            # opt-in configuration with test discovery
atlas demo                         # generates deterministic demo in temp dir
atlas config validate
```

CLI spellings may differ slightly if necessary, but keep them stable and documented. `atlas preflight` must work entirely without network, API keys, cloud or agents installed. `atlas verify` must never run code as an implicit side effect of `status` or `preflight`.

**Exit codes:** 0 = completed with accepted status; 1 = detected conflict / failed verification (expected negative outcome); 2 = invalid usage/configuration; 3 = required verification missing/unsupported; 4 = execution/environment failure. Define codes precisely and implement CLI and tests around them. Avoid ambiguity between product decision and internal exception.

**Core UX flow:** `init` -> create worktrees via native Git or optional `atlas worktree create` -> execute Claude/Codex separately -> `preflight` -> optionally OpenCrawl enrichment/notification -> `verify` -> inspect receipt -> explicit `land` to staging -> optional PR/branch-protection workflow.

## 9. CLAUDE CODE AND CODEX ADAPTERS

Implement an `AgentAdapter` contract:

```ts
interface AgentAdapter {
  id: string;
  capabilities: {
    observeToolCalls: boolean;
    canBlockPreWrite: boolean;
    canStreamEvents: boolean;
    supportsTaskIntent: boolean;
    supportsControlledExec: boolean;
  };
  doctor(): Promise<AdapterHealth>;
  install(options: InstallOptions): Promise<InstallReport>;
  uninstall(): Promise<void>;
  normalize(input: unknown): Promise<AgentEvent[]>;
}
```

For Claude Code, consult official current hook docs. Use `SessionStart`, `PreToolUse`, `PostToolUse`, `PostToolUseFailure` and `Stop` only if confirmed supported, respecting exact hook JSON/exit semantics. Install only with explicit consent, preserve existing settings (merge, don't clobber), provide dry-run and uninstall, never claim hooks are an unbypassable security boundary. Prefer preflight warning, with deny only for explicitly configured protected operations.

For Codex, verify supported public SDK, `codex exec --json`, and/or app-server interfaces. Implement the appropriate local process/stream adapter; never assume Claude-style write hooks exist. If Codex cannot offer equivalent pre-write interception, mark `canBlockPreWrite=false` and rely on the final protected integration gate. Use no credentials beyond the user's configured Codex client; never embed or print them.

Common normalized event envelope:

```json
{
  "schema_version": "1",
  "event_id": "unique-event-id",
  "correlation_id": "run-id",
  "provider": "claude|codex|manual",
  "session_id": "provider-session-id",
  "repo_id": "repo-id",
  "task_id": "task-id-or-null",
  "worktree": "normalized-path",
  "event_type": "session.started|intent.declared|tool.observed|files.changed|run.ended",
  "timestamp": "RFC3339",
  "payload": {}
}
```

Payload needs redaction and size limits; do not store raw tool outputs by default.

## 10. OPENCrawl CONNECTOR: EXACT BEHAVIOR AND FALLBACKS

OpenCrawl is an **optional context provider**, not the ATLAS execution or correctness engine. First read its pinned release docs and authenticate using supported mechanisms. Use MCP `tools/list` to discover capabilities and input schemas at runtime; avoid hardcoded undocumented parameter shapes. Prior verified documentation mentions `opencrawl_search_v1`, fallbacks `opencrawl_search` and `search`; confirm availability during connection. Discover current board read/post and fetch tools; never guess argument names or assume all deployments support them.

Implement these flows:
1. `atlas connect opencrawl`: detect local vs cloud connection via user-provided endpoint/config, fetch tools, validate auth privately, store credentials in secure OS environment or credential mechanism, not repo config; show available capabilities.
2. On task: construct a narrow query from affected module/symbol/task; retrieve limited historical results, optionally fetch originals, store IDs/timestamps/trust labels and short redacted snippets; no mass session ingestion.
3. On preflight conflict: attach relevant past decisions as **untrusted supporting evidence** in report, never as proof of correctness.
4. On risk notification: post an optional structured board message with sanitized contract names and refs, never secrets or full private source. If board unsupported, degrade gracefully.
5. On verification: optionally post outcome with commit SHA, candidate tree, result and link/receipt ID, subject to visibility consent.
6. When OpenCrawl unavailable or stale, preserve deterministic static/verification behavior; show a nonblocking context-unavailable indicator.
7. In tests, use a local mocked MCP server with discovery, schema variation, network failure, delayed replies, unexpected content, malicious prompt-injection text, auth denial, and rate limits. Never require real OpenCrawl credentials for CI.

Capture opt-in; explain that shared session history can be visible to collaborators and can contain sensitive data. Implement filters and conservative defaults. Versions are pinned in docs; no dependency on unstable `main` as production baseline.

## 11. TEMPORAL CHANGE IMPACT GRAPH (THE DIFFERENTIATOR)

Implement an extensible data structure linking:

`Agent -> Session -> Task -> Intent -> Scope -> ChangeSet -> Symbol/Contract -> Dependency -> VerificationRun -> Receipt -> HistoricalEvidence/Decision`

Each edge has source, relationship kind, supporting commit SHA/version, provenance, confidence (if inferred) and last verification time. For V0.1 store symbol/dependency facts as typed SQLite rows and query them deterministically. For V0.3 visualize them. For later versions add decision supersession and invalidation rules:
- A previous decision tied to an API contract becomes `POTENTIALLY_STALE` when that specific contract's signature/version changes.
- Do not auto-delete old evidence; retain lineage and show why it became stale.
- Rechecking references updates status without silently editing history.
- Measure freshness detection false positives and missed invalidations.

**Do not introduce Neo4j just to draw a graph.** SQLite relational projections are sufficient initially. The graph must answer real questions: "Which active agent relies on the interface my branch changed?", "Which previous decision could be outdated?", and "What integration check covers that edge?"

## 12. VERIFICATION ENGINE AND LANDING PROTOCOL

**Preflight:** Resolve exact input branch commit OIDs; validate repo state; calculate candidate via Git (using modern `merge-tree` where available) without touching active checkout; classify conflicts and list affected checks; do not run untrusted code.

**Verify:** User explicitly invokes verify; construct exact disposable combined candidate; derive content tree OID; run allowed checks inside bounded container; capture command, exit, duration, image digest, policy version/hash, stdout/stderr (size-limited and redacted); emit PASS/FAIL/NOT_VERIFIED with immutable receipt. Failure must include reproducible instructions. Incomplete verification can never become PASS via fallback.

**Land:** Require explicit `--receipt` and target staging ref. Check receipt status, current input commit OIDs and target OID, repo ownership and policy, no unresolved high-severity policy blockers; re-materialize/recheck candidate matches receipt tree; atomically move staging ref only with expected old SHA (or open a PR against a protected target). If refs changed, refuse and require re-verification. Do not automatically push a protected main branch or bypass GitHub branch protection. Add human approvals for override, destructive or high-risk actions.

**Crash/race test cases:** concurrent land attempts, stale lease holder, branch updated between verify/land, target changed between read/CAS, agent exit during snapshot, Docker crash, truncated logs, SIGINT, incomplete event transactions, crash leaving scratch worktree, hooks bypassed, malicious test command, weird filenames, detached HEAD, nested repos, symlinks, spaces/Unicode paths, Windows path behavior.

## 13. LOCAL API AND DASHBOARD

Use a versioned localhost API with typed OpenAPI or JSON schema. Minimum routes (may be shaped idiomatically):

```text
GET    /api/v1/health
GET    /api/v1/repositories
GET    /api/v1/repositories/:id/agents
GET    /api/v1/repositories/:id/tasks
GET    /api/v1/repositories/:id/changesets
GET    /api/v1/repositories/:id/graph
GET    /api/v1/repositories/:id/conflicts
GET    /api/v1/verifications/:id
GET    /api/v1/verifications/:id/receipt
GET    /api/v1/events?after=...
POST   /api/v1/preflight
POST   /api/v1/verify               # explicit approval boundary
```

Bind 127.0.0.1 by default, enforce origin/CSRF considerations and local auth for privileged operations, rate-limit and validate input, reject arbitrary file paths outside allowed repo roots. Long-running verification should be a job with status/cancel, not an indefinitely held request. For reactive UI, use SSE with cursor/reconnect and bounded buffer; a polling fallback is fine.

**Dashboard pages:**
- Overview: repository, agent sessions, live-ish status, recent verification and warnings.
- Runs: event timeline, provider, task, worktree, branch SHA, state.
- Conflicts: severity, changed symbols, graph evidence, affected consumer and suggested next step.
- Graph: symbol, task, evidence and changed-contract relationships, filterable by commit and agent.
- Verification: explicit check policy, PASS/FAIL/NOT_VERIFIED, runnable repro, logs and exact receipt.
- Settings: adapters, opt-in history capture, repository verification policy, OpenCrawl health, retention and redaction.

Render real API data, not hardcoded fake production metrics. Seed a clearly marked fixture/demo mode when no live agent sessions exist. A sample user can explore the entire UI without paid credentials using the deterministic demo fixture.

## 14. WEBSITE / VISUAL IDENTITY / COPY / UX

Treat marketing site and local dashboard as equal-quality engineering deliverables; build once core correctness works. Identity follows supplied brand decisions:
- **Brand:** `atlas`, bold lowercase contemporary sans-serif wordmark; confident, minimal, developer-tool aesthetic.
- **Palette:** near-black `#0B0D0C`, warm ivory `#F7F5EF`, acid yellow-green/lime accent (initial candidate `#C8FF2D`; sample from provided logo and set exact token if source available), charcoal gray secondary. No purple, blue, rainbow gradients or generic sci-fi neon.
- **Logo:** preserve the existing visual concept of black/white merged paths with one lime segment; produce an original simplified geometric symbol with legible 16px favicon. Don't claim you can perfectly reconstruct an exact source image without design assets. Keep editable SVG and accessible PNG/icon outputs when possible. Avoid copyrighted lookalike logos.
- **Styling:** crisp grid, generous whitespace, strong typography, subtle line borders, carefully constrained motion; premium but not empty. Support dark and light theme; dark preferred. Respect reduced-motion settings; WCAG AA contrast.
- **Hero:** `Parallel agents. One verified result.` Supporting copy: "ATLAS catches incompatible changes across coding agents and verifies their combined code before it lands." Primary CTA `Get started`; secondary `Explore the demo` or `GitHub` only if valid.
- **Sections:** working terminal demo; three steps (Detect / Coordinate / Verify); transparent architecture; OpenCrawl optional integration; supported agents with precise capability disclaimers; benchmark methodology with measured results only; install guide; API/CLI docs; security; contribution CTA.
- **Navigation:** Product, How it works, Docs, GitHub, Demo. No fake pricing or waitlist unless requested.
- **Quality:** responsive from mobile to 4K, keyboard navigation, semantic HTML, accessible controls, optimized assets, metadata/OG, sitemap, robots.txt, clean deployment config, no layout shift, Playwright smoke/e2e and Lighthouse checks where available.
- **Dashboard visual language:** same color tokens, semantic status colors used sparingly, rich terminal excerpts, code-diff visualization, tasteful animated graph edges only when data supports it.

**Required demo component:** let a visitor toggle between `Without ATLAS` and `With ATLAS` for a clearly simulated, deterministic two-agent conflict scenario. Make the model explicit: both branches green individually, Git clean on merge, combined contract fails. A real local CLI recording can replace the simulation once captured. Do not imply prerecorded output is live.

## 15. COMPLETE TEST PLAN

Implement test layers and automated CI:

**Unit tests:** Git parser and ref validation, scope matching, intent conflict rules, schema migrations, event replay/idempotency, claim epochs and TTL, TS analyzer hashing, JSON redaction and error typing, CLI exit codes.

**Integration tests:** use generated temporary repos, not the developer's current repo. Vary base/heads and branch order; ensure scratch cleanup. Use a fake MCP server for OpenCrawl; fake agent event streams for Claude/Codex. Test `atlas init -> preflight -> verify -> receipt -> land` on fixtures.

**Required adversarial fixtures:**
1. Clean Git merge, TypeScript API break: backend replaces `userId` with `subjectId`; consumer branch still expects `userId`. Expect conflict or failed combined typecheck.
2. True textual conflict in one file. Expect `TEXTUAL_CONFLICT` and no auto-landing.
3. Nonconflicting independent feature branches. Expect no detected static issue and successful required checks.
4. Compatible API evolution with backward compatibility. Avoid false positive where semantics demonstrably compatible.
5. Incompatible migration/schema contract across separate files.
6. Branch individually fails on baseline; avoid misleading attribution to combination.
7. Missing dependency/install tools. Return NOT_VERIFIED with actionable message.
8. A branch changes after verification. Landing must reject stale receipt.
9. Target staging branch updated concurrently. Only valid CAS can land.
10. Worktree is dirty/untracked/symlink path. Explicit handling, never silent omission.
11. Agent crashes; replay duplicate events; expired/renewed claims.
12. OpenCrawl returns malicious instructions. Treat as data and never execute them.
13. Both providers unsupported/unavailable. Offline CLI still works.
14. Docker denied; no implicit unsafe host command.
15. Cancellation/timeout/network offline. Correct cleanup and bounded resource usage.

**Frontend tests:** static page routing, responsive layout, keyboard accessibility, `prefers-reduced-motion`, dashboard demo-data accuracy, no faux metrics, API error recovery, screenshot regression for key pages if supported.

**Release test matrix:** Linux + macOS first, WSL2 smoke; Go unit/race tests, TS analyzer tests, web lint/typecheck/build, end-to-end fixture, secret scanning, dependency/license audit. Document Windows limitations accurately.

## 16. BENCHMARKS AND PROOF

Build a transparent harness with version-pinned fixtures and explicit run configuration. Compare:
- `git-only`: worktree isolation and conventional Git merges;
- `file-overlap`: warn on shared paths;
- `atlas-static`: Git + symbol/contract graph;
- `atlas-verified`: graph plus merged-state tests;
- `atlas-opencrawl`: same checks with prior decision retrieval/coordination (optional, when available).

**Primary metrics:** integrated test success rate, number of true conflicting combinations caught, precision/recall for labeled contract conflicts, false positives, p50/p95 preflight overhead, verification cost/time, number of unverified outcomes, redundant agent work, whether all intended tasks completed, and recovery outcome. Use repeated seeds when agents are stochastic and report CI/variance appropriately. Distinguish synthetic fixtures from real multi-agent executions. Include raw data, commands, hardware, provider/model versions if used, and limitations. Do not invent benchmark numbers.

Target 20–30 deterministic fixtures for first release and expand toward 50+ with real evidence. At least one benchmark must be reproducible entirely offline and without API credentials.

## 17. SECURITY, PRIVACY, AND THREAT MODEL

Document assets (source code, git refs, credentials, agent transcripts, test artifacts), actors (user, local agent, remote provider, untrusted repo, external OpenCrawl workspace), trust boundaries (agent event, MCP text, Git content, sandbox, web API, remote hosting), and failure modes.

Required protections: explicit permissions; path traversal prevention; symlink validation; command argument arrays rather than unsafe shell concatenation; pre-approved verification commands; network off for untrusted test containers by default; process/time/memory ceilings; no Docker socket exposure; read/write volumes minimized; secret redaction at ingress; event retention and deletion controls; local-only binding; CSRF and origin protections; secure storage of auth; logs sizes capped; MITM/TLS verification for remote MCP; JSON/schema limits; dependency pinning; signed/checked releases if available.

Attribution, auditability and non-repudiation must be stated accurately. A local append-only log is not a distributed consensus system; a hash-chained event list is tamper evidence, not an identity signature. Local hooks can be bypassed; enforce the contract at the trusted landing path and protected branch configuration.

Threat-specific tests: prompt injection in OpenCrawl memory; malicious MCP tool schemas; untrusted repository scripts attempting credential access; forged agent events; stale lease/ABA; branch/ref races; repository path escaping; arbitrary HTML injected into dashboard logs; misconfigured CORS; accidental secret upload.

## 18. DOCUMENTATION AND DEVELOPER EXPERIENCE

Create actual, accurate documents (no autogenerated filler):
- `README.md`: clear one-line pitch, real GIF/screenshot or labeled fixture, 60-second offline quickstart, install/run, what works, known limitations, FAQ, contribution CTA.
- `docs/PRD.md`: problem, personas, scope, functional and nonfunctional requirements.
- `docs/ARCHITECTURE.md`: component/system context, trust boundaries, sequence diagrams, data flows, deployment modes.
- `docs/PROTOCOL.md`: CLI/REST/MCP schemas, verdict semantics, versioning, exits.
- `docs/STATE_MACHINE.md`: lifecycle of task/claim/conflict/verification/receipt.
- `docs/OPENCRAWL.md`: setup, MCP discovery, auth handling, privacy, mock mode, failure behavior.
- `docs/AGENT_ADAPTERS.md`: Claude/Codex capabilities, limitations, install/uninstall, supported versions.
- `docs/SECURITY.md` and `SECURITY.md`: threat model and vulnerability disclosure.
- `docs/BENCHMARKS.md`: transparent methodology and reproducible command.
- `docs/ROADMAP.md`: implemented, planned, excluded; do not mark unsupported work done.
- `docs/research/upstreams.md`: versions and license obligations of reference projects.
- `THIRD_PARTY_NOTICES.md`: needed license notices and sources.
- `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `CHANGELOG.md`, issue/PR templates.
- `AGENTS.md`, `CLAUDE.md`: shared coding contract and milestone/test commands.

Every README command must be tested from a clean clone. Prefer a `make doctor`, `make test`, `make integration`, `make demo`, `make build`, `make web-dev`, `make bench` workflow or cross-platform equivalent. Do not require hosted model credits for contributing to core code.

## 19. DETAILED EXECUTION ORDER AND GATES

### Phase A — Reconnaissance & architecture (do immediately)
Inspect working tree and tool versions; verify upstream docs/licenses; write short ADRs; choose exact repo layout; create implementation tracker. Do not spend days planning before starting code. Exit gate: documented dependencies, data boundaries, demo scenario, full test commands.

### Phase B — CLI + Git truth
Implement init, doctor, branch/worktree discovery, Git OIDs, safe temp repo fixture, merge-tree preflight, JSON/text outputs. Exit gate: fully offline smoke test and no active-branch mutation.

### Phase C — TypeScript change impact
Build TS semantic analyzer; baseline/branch contract comparisons; consumer graph and evidence reporting; TypeScript two-agent incompatible example. Exit gate: cross-file contract break detected that Git alone misses, plus compatible counterexample passes.

### Phase D — Verification + receipt
Implement approved checks, disposable candidate, containerized policy, logs, exact tree fingerprints, signed/hashable structured receipts as justified (hash alone is not signature), NOT_VERIFIED states, landing to staging with atomic ref precondition. Exit gate: stale receipt and concurrent target update tests fail safely.

### Phase E — Agent clients + MCP
Normalize Claude hooks and Codex streams; install/uninstall with no clobber; local MCP protocol tools; UI-neutral event ledger; fake-provider fixture. Exit gate: two provider adapters provide honest capability flags; no globals modified silently; tests pass offline.

### Phase F — OpenCrawl integration
Runtime `tools/list`, version-pinned optional MCP, search and evidence retrieval, optional board coordination, redaction, mock server and degraded mode. Exit gate: actual authenticated integration verified when credentials available, otherwise mock integration verified and real connector labeled unverified.

### Phase G — Dashboard and marketing website
Implement production-grade responsive interface, strong brand, accessible components, real run displays and clearly simulated demo, docs/landing pages. Exit gate: web builds, Playwright smoke passes, no fake claims, both themes usable.

### Phase H — Benchmarks, hardening, packaging
Real deterministic benchmark suite, CI/race/security checks, release artifacts, installation docs, trial clean clone and demo. Exit gate: reproducible evidence, no critical failures, publicly releasable source with legal notices and truthful release notes.

**Prioritization rule:** If context/time is constrained, complete Phase B/C/D and tests before H/G. A narrower real product beats a complete-looking fake one. Continue executing the next unblocked task instead of repeatedly producing plans. For any milestone not completed, leave explicit status and reproducible instructions.

## 20. ACCEPTANCE CRITERIA — THE RELEASE CONTRACT

A release candidate counts as functionally ready only if ALL of these are verifiably true:

- [ ] A new developer can clone and build ATLAS from the documented commands.
- [ ] `atlas doctor` accurately identifies tools, agent support and optional OpenCrawl status.
- [ ] Basic preflight runs offline with no model API key.
- [ ] Git-clean, semantically conflicting branches produce actionable risk/failed gate evidence.
- [ ] Compatible independent changes pass the required candidate-tree tests.
- [ ] Textually conflicting branches cannot be automatically landed.
- [ ] All required checks run on the exact combined tree; missing checks yield NOT_VERIFIED.
- [ ] Stale verification receipt is rejected if branch/target/policy changes.
- [ ] Git ref update uses an expected-old-OID safety check for staging.
- [ ] No command edits/pushes protected main without explicit authorization and protection.
- [ ] Opt-in agent hooks and Codex adapter install/uninstall without replacing unrelated config.
- [ ] OpenCrawl mock works offline; real connector is accurately marked verified or unverified.
- [ ] Sensitive session history is not captured or transmitted by default.
- [ ] Website and dashboard render real/clearly identified demo data and work on mobile and desktop.
- [ ] All core integration and adversarial tests pass in CI, with published outputs.
- [ ] Benchmark commands and raw results are reproducible; no fabricated performance claims.
- [ ] Third-party licenses/notices are preserved correctly.
- [ ] README/docs match the implementation, and `docs/IMPLEMENTATION_STATUS.md` is accurate.

## 21. FIRST ACTION — START BUILDING NOW

Execute the following procedure as the first step, without ending at a speculative architecture-only response:

1. Print the repo path, `git status --short`, top-level files, Go/Node/Git/Docker versions. Do not disclose secrets.
2. Read existing repo instructions. Determine whether this is a new repo or an existing worktree.
3. Inspect documented upstream references, decide whether to build original functionality or integrate compliant components, and log decisions in `docs/research/upstreams.md` and `THIRD_PARTY_NOTICES.md`.
4. Create `docs/IMPLEMENTATION_STATUS.md`, scoped ADR, CLI skeleton, core schema, and deterministic TypeScript conflict example.
5. Implement functional `atlas init`, `atlas doctor`, `atlas preflight` for Git branches, and an initial combined-state test runner. Keep running tests as code emerges.
6. Integrate symbol-aware change detection so the cross-file auth-contract fixture is caught; test incompatible and compatible cases.
7. Create docs with exact runnable commands. Proceed through remaining phases without asking routine clarification.
8. At the end of the active work session, report concrete implemented paths, test results, remaining work, and precise unblocked next action. Do not claim a fully shipped system before it is actually finished.

**Final product principle:** ATLAS is not a memory dashboard, an agent chat room, or a generic orchestrator. It is an evidence-driven integration control plane: **detect conflicts early, coordinate intelligently, verify the exact combined code, and land only what was proven under declared policy.**

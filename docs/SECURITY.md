# Security boundaries

Assets: source code, repository refs, verification policies, local ledger, logs and provider credentials. Untrusted inputs include repository content, agent events, MCP responses and web requests.

Preflight runs trusted Git and the bundled compiler only. Candidate Git has isolated configuration, disabled hooks, disabled lazy fetches and no configured custom merge drivers. The source checkout and refs are not modified. Symlinks and submodules are unsupported and result in UNKNOWN.

Verification is opt-in through an approved policy hash and explicit verify invocation. Docker runs nonroot with network disabled, no-new-privileges, dropped capabilities, read-only rootfs, bounded memory/CPU/PIDs, and timeouts. Only disposable source is mounted. Logs are capped and common credential patterns are redacted; redaction is best effort, not a guarantee for arbitrary secrets emitted by tests.

Landing accepts only receipt-bound staging refs under refs/heads/atlas/. Symbolic and checked-out targets are denied. Input refs and the target old OID are checked in one Git ref transaction. Receipts are local tamper-detecting hashes, not authenticated signatures. Same-user unrestricted agents are outside the isolation boundary and can bypass ATLAS using Git directly.

Known hardening gaps: exhaustive power-loss testing of recovery (landing journal, expired-container and owned scratch recovery are implemented), external concurrent policy-file edits, exhaustive Windows filename semantics, and full hostile-container adversarial coverage. Do not treat this development build as production ready.

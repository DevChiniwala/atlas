# Protocol version 1

CLI responses use JSON. `--repo PATH` chooses a local repository. `--json` and `--no-color` are accepted; JSON is currently the only report renderer. Branch inputs are local branch names or full `refs/heads/` refs, never shell commands. Exactly two distinct branches and one merge base are supported.

Exit codes: 0 successful operation or no static conflict detected; 1 detected conflict, failed verification or refused landing; 2 invalid invocation/configuration; 3 UNKNOWN static analysis or NOT_VERIFIED gate; 4 execution/environment failure. Exit 0 from preflight is not permission to land.

## Policy

`atlas init` creates `.atlas/config.json` and a private ledger under the Git common directory. The initial policy is deliberately unusable. A valid policy looks like:

```json
{"version":1,"image":"sha256:<64 lowercase hex characters from docker image inspect>","checks":[{"name":"typecheck","argv":["/usr/local/bin/node","/opt/atlas/node_modules/typescript/bin/tsc","--strict","--noEmit","--ignoreConfig","auth.ts","consumer.ts"],"timeout_seconds":30}]}
```

The digest placeholder must be replaced with a local image ID. Every check is required. There must be 1–16 uniquely named checks, absolute executable paths, and timeouts of 1–600 seconds. The user reviews the full image/argv policy, then runs `atlas config approve --accept-execution`. Approval is stored separately by policy hash; editing the policy invalidates it. Repository scripts are executable only inside this explicitly approved container policy.

`atlas verify A B --target refs/heads/atlas/staging` creates a receipt. `atlas receipt show ID` displays it. `atlas land --receipt ID --target refs/heads/atlas/staging` is separate and explicit. It requires PASS, complete checks, the same current policy, unchanged input refs/tree and target old OID. Target refs must be under `refs/heads/atlas/`, nonsymbolic and not checked out. Existing staging must be an ancestor of both inputs before verification.

Reports carry schema version, repository/common directory, base/input commit OIDs, refs, candidate tree OID, classification, gate and compiler evidence. Receipt records additionally contain immutable image ID, policy hash, check argv/status/exit/log/duration, creation time and receipt hash. Hashes are not signatures.

## Local API

`atlas open` binds only `127.0.0.1:7431`. The random token is printed in a URL fragment, removed from the address bar and retained in browser session storage. Except GET `/api/v1/health`, API requests require `Authorization: Bearer TOKEN`. Host and Origin are checked; no cross-origin access is enabled.

- GET `/api/v1/state`: bounded repository/tasks/claims/events/receipts/graph projection.
- POST `/api/v1/preflight`: JSON `{ "left":"a", "right":"b" }`.
- POST `/api/v1/verify`: same fields plus `"approved":true`; requires a separately approved policy. Returns a job ID, HTTP 202.
- GET `/api/v1/jobs/ID`: job state and eventual receipt.
- POST `/api/v1/jobs/ID/cancel`: requests cancellation. Only one verifier runs at a time; jobs are retained in bounded process memory.

API jobs are not durable across server restarts; receipts/events are durable. Schema files and a full route-level rate limiter remain unfinished. The stdio MCP server currently exposes only read-only `atlas_status` and `atlas_preflight`; verification remains CLI/local-HTTP only.

# ATLAS REST API Reference

The ATLAS API server runs on `127.0.0.1:7431` (started by `atlas open`). All endpoints require a bearer token from the startup output. Responses are JSON.

## Authentication

Include the token in every request:

```
Authorization: Bearer <token>
```

The token is printed to stderr when the server starts. It is randomly generated per session.

## Health

### GET /api/v1/health

Returns `200` with no body. Use for liveness checks.

## Branches

### GET /api/v1/branches

List repository branches (up to 500).

**Response:**

```json
{
  "branches": [
    { "ref": "refs/heads/main", "sha": "abc123..." },
    { "ref": "refs/heads/feature/x", "sha": "def456..." }
  ],
  "truncated": false
}
```

## Policy

### GET /api/v1/policy

Returns the current verification policy status.

**Response (configured):**

```json
{
  "status": "valid",
  "approved": true,
  "policy_hash": "sha256:...",
  "version": 1,
  "image": "sha256:...",
  "checks": [
    { "index": 0, "timeout_seconds": 60, "argument_count": 5 }
  ],
  "commands_redacted": true
}
```

**Response (not configured):**

```json
{
  "status": "missing",
  "approved": false
}
```

## Analysis

### POST /api/v1/preflight

Run static conflict analysis between two branches.

**Request:**

```json
{
  "left": "branch-a",
  "right": "branch-b"
}
```

**Response:** Preflight report (same schema as `atlas preflight` CLI output).

| Status | Meaning |
|--------|---------|
| 200 | Analysis complete |
| 400 | Invalid JSON or branch names |
| 422 | Candidate unavailable (branches don't exist or can't merge) |
| 500 | Analysis failed |

### POST /api/v1/verify

Run full container verification. Requires an approved policy and explicit consent.

**Request:**

```json
{
  "left": "branch-a",
  "right": "branch-b",
  "approved": true
}
```

**Response:** Job ID for async polling.

| Status | Meaning |
|--------|---------|
| 200 | Verification started |
| 403 | `approved: true` not set |
| 422 | No valid approved policy |
| 429 | Verification already running |

### GET /api/v1/jobs/:id

Poll a running verification job.

**Response:**

```json
{
  "id": "...",
  "state": "running",
  "left": "branch-a",
  "right": "branch-b",
  "started": "2026-12-05T10:00:00Z"
}
```

States: `running`, `completed`, `failed`.

### POST /api/v1/jobs/:id

Cancel a running job. Returns `202` on success.

## Temporal Change Graph

### GET /api/v1/graph

Returns the full temporal change impact graph.

**Response:**

```json
{
  "sessions": [...],
  "changesets": [...],
  "symbols": [...],
  "edges": [...],
  "decisions": [...]
}
```

### GET /api/v1/graph/affected?path=FILE&name=SYMBOL

Find agents affected by changes to a specific symbol.

**Response:**

```json
{
  "affected": ["claude", "codex"]
}
```

### GET /api/v1/graph/stale

List decisions that may be outdated due to newer changes.

**Response:**

```json
{
  "stale_decisions": [...]
}
```

### GET /api/v1/graph/coverage?path=FILE&name=SYMBOL

Check receipt coverage for a symbol.

**Response:**

```json
{
  "coverage": { ... }
}
```

## Coordination

### GET /api/v1/tasks

List tasks (up to 200, newest first).

**Response:**

```json
{
  "tasks": [
    { "id": "...", "title": "...", "status": "open", "created_at": "..." }
  ]
}
```

### GET /api/v1/agents

List agent claims and sessions.

**Response:**

```json
{
  "claims": [
    { "scope": "symbol:Auth", "agent": "claude", "epoch": 1, "expires_ms": 300000, "state": "held" }
  ],
  "sessions": [
    { "id": "...", "agent": "claude", "branch_ref": "refs/heads/claude/fix", "status": "active" }
  ]
}
```

### GET /api/v1/changesets

List changesets (up to 200, newest first).

**Response:**

```json
{
  "changesets": [
    { "id": "...", "session_id": "...", "receipt_id": "...", "base_sha": "...", "head_sha": "...", "created_at": "..." }
  ]
}
```

### GET /api/v1/decisions

List verification decisions (up to 200, newest first).

**Response:**

```json
{
  "decisions": [
    { "id": "...", "receipt_id": "...", "contract_path": "src/auth.ts", "contract_name": "validateToken", "assessment": "PASS", "reason": "..." }
  ]
}
```

## Receipts

### GET /api/v1/receipts/:id

Retrieve a specific verification receipt by ID.

**Response:** Full receipt JSON (same schema as `atlas receipt show`).

| Status | Meaning |
|--------|---------|
| 200 | Receipt found |
| 400 | Invalid receipt ID format |
| 404 | Receipt not found |
| 500 | Receipt integrity check failed |

## Aggregate State

### GET /api/v1/state

Returns combined state snapshot for the dashboard.

**Response:**

```json
{
  "repository": { "root": "...", "common": "..." },
  "mode": "live",
  "tasks": [...],
  "claims": [...],
  "events": [...],
  "receipts": [...],
  "graph": [...]
}
```

## Error Format

Non-200 responses return a plain text error message. When the server is started with `--verbose`, detailed error information is logged to stderr.

## Rate Limiting

The API enforces a local rate limit. Exceeding it returns `429 Too Many Requests`.

## Security Notes

- The server binds to `127.0.0.1` only — not reachable from the network
- Origin and Host headers are validated; cross-origin requests are denied
- Bearer token is required for all endpoints except `/api/v1/health`
- No credentials, tokens, or executable paths are included in responses (`commands_redacted: true` in policy)

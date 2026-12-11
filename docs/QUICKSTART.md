# Build and run the offline fixture

Use Git with merge-tree --write-tree, Go1.27.5, Node22.24.0 and pnpm10.33.2.
Install the pinned dependencies once; core preflight then needs no network,
provider account, API key or installed coding agent. This is an early beta.

## Build in the source checkout

~~~sh
git clone https://github.com/DevChiniwala/atlas.git
cd atlas
pnpm install --frozen-lockfile --ignore-scripts
go build -o bin/atlas ./cmd/atlas
./bin/atlas version
./bin/atlas doctor
pnpm demo
~~~

On Windows build bin/atlas.exe and use .\bin\atlas.exe; pnpm demo chooses the
platform binary automatically. Source builds use the development version unless
linked by the package builder; released archives report their actual linked version.
Keep the executable in bin/ relative to analyzer/adapters/web assets. Do not copy
only the Go binary into a global directory. [Complete packages](PACKAGE_README.md)
retain the required runtime layout and notices.

The demo creates disposable Git repositories. Both branches typecheck separately;
one changes AuthResponse.userId to subjectId, while another adds a caller of the
old field. Git merges cleanly; ATLAS reports CONTRACT_BREAK with compiler locations.
A compatible control has no detected static conflict. Without an approved image,
verification remains NOT_VERIFIED; a clean merge or static report is not a receipt.

## Analyze your repository

From the ATLAS checkout, replace /absolute/project with your actual repository:

~~~sh
./bin/atlas --repo /absolute/project init
./bin/atlas --repo /absolute/project preflight agent/a agent/b
~~~

init creates an incomplete, unapproved .atlas/config.json and private state under
the Git common directory. It does not approve execution or change active branches.
Use exact committed branches; dirty/untracked source is not silently included.
Exit0 means no detected static conflict,1 a conflict,2 invalid usage/config,
3 missing/unknown verification and4 an execution/environment error.

Task coordination is advisory and cannot approve landing:

~~~sh
./bin/atlas --repo /absolute/project task create "Update auth"
./bin/atlas --repo /absolute/project task update TASK_ID in_progress
./bin/atlas --repo /absolute/project task update TASK_ID completed
~~~

Replace TASK_ID with the actual returned ID. Failed tasks can retry through open;
completed tasks are terminal. Task state never implies verification PASS.

## Explicit container verification

Docker with a local Linux engine is optional for analysis and required for actual
execution. From the ATLAS source checkout, deliberately build the pinned image:

~~~sh
docker build -f scripts/verifier.Dockerfile -t atlas-verifier:dev .
ATLAS_TEST_IMAGE=$(docker image inspect atlas-verifier:dev --format '{{.Id}}') pnpm demo
~~~

Building downloads pinned public bases. Subsequent verification uses the local
immutable image ID, no network, no host bind mounts and no host fallback. The
fixture tests both branches and their combination, rejects failing/stale receipts,
then explicitly lands its compatible control to its own staging ref using CAS.
It never lands into a user's active checkout. For PowerShell, use the
[tested equivalent](../README.md#verify-the-exact-candidate).

For a real project, review [the policy format](PROTOCOL.md#policy), select actual
required checks with absolute executable paths inside the approved image, validate
and approve their exact policy hash before executing:

~~~sh
./bin/atlas --repo /absolute/project config validate
./bin/atlas --repo /absolute/project config approve --accept-execution
./bin/atlas --repo /absolute/project verify agent/a agent/b
~~~

There is no implicit npx/install/host-shell runner. A placeholder image, relative
executable, missing tool, timeout or failed check cannot produce PASS. Read the
actual receipt before the separate explicit land command; source/target/policy
changes invalidate prior authorization.

## Local dashboard and next references

~~~sh
pnpm --filter @atlas/web build
./bin/atlas --repo /absolute/project open
~~~

Open the private loopback URL printed to stdout. The command serves the dashboard;
it does not automatically control a browser. Keep its token fragment private.
The public website is a labeled fixture and never connects to local project APIs.

See [architecture](ARCHITECTURE.md), [REST reference](API_REFERENCE.md),
[protocol](PROTOCOL.md), [implementation status](IMPLEMENTATION_STATUS.md) and
[agent adapters](AGENT_ADAPTERS.md). Authenticated provider/OpenCrawl trials remain
separate opt-ins; no paid model call is required to contribute to the offline core.

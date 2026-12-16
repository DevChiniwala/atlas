# Use the local dashboard

Start with a project that has two committed local branches. Build ATLAS
using the [source setup](../README.md). From the ATLAS checkout, build
the dashboard and point the CLI at the Git repository you want to inspect.

```sh
pnpm --filter @atlas/web build
./bin/atlas --repo /path/to/project open
```

On Windows the executable is `bin\atlas.exe`. Open the private URL printed
by the command. Keep that terminal running. Avoid sharing the link, which
contains the session credential. The browser removes the fragment on
connection. **Local connection** identifies a live ledger. Check the exact
repository folder under **Settings** before starting verification.

## Inspect your first pair

1. Choose **Inspect branches** on Overview, or open **Conflicts**. Pick two
   local branches and select **Run preflight**. Commit any changes you want
   analyzed first. A clean Git merge can still contain a contract mismatch.
2. Read the classification and evidence. **Graph** connects recorded
   contracts and callers. Select a node to inspect it or use the graph table
   with the keyboard. **Runs** lists sessions, outstanding advisory claims
   and recent events. An empty graph can mean no recorded facts.
3. Choose **Review these branches**. Confirm the two commits and policy.
   If the policy is incomplete, run `atlas config explain --text` in the
   project and review the [policy guide](PROTOCOL.md#policy). Preflight
   does not run project checks.
4. To execute the approved checks on a disposable candidate, approve this
   run and choose **Verify candidate**. If the selection changed, refresh
   and review again. Closing the tab does not cancel a running job.
   Use **Cancel** and confirm its status.
5. Read the result and compare the exact inputs, candidate tree and policy.
   A move before the server's initial branch lookup is still possible with
   [v1](PROTOCOL.md#local-api). Staging is a separate CLI operation.

| Verdict | How to respond |
| --- | --- |
| PASS | Confirm that the saved receipt matches the intended candidate before requesting staging. |
| FAIL | Inspect the failed check or conflict. Repair the affected branch and run a new review. |
| NOT_VERIFIED | Resolve missing evidence, approval or environment problems. Keep staging blocked. |

## Find a result without executing checks

Overview shows up to 30 recent receipts. Search by branch, receipt ID or
commit prefix, then filter by verdict. The evidence panel follows the
selection. **Open in Verification** retrieves that saved receipt. To find
an older receipt, paste its ID under **Find a durable receipt** and choose
**Load receipt**. Review downloaded JSON for sensitive project details
before sharing it. A receipt hash checks content integrity. It cannot prove authorship.

![Sample dashboard with a failed auth contract and a passing repair](evidence/dashboard-overview-sample.png)

The illustration shows **Sample data**. It uses simulated branches and
results. From an empty ledger choose **Explore sample data** to try it.
The public website cannot read the local ledger.

## Recover a session

- If the ledger stops refreshing, use **Retry connection**. Previously
  loaded information may be stale. Refresh after a server restart using the
  new private URL. Job IDs are temporary. Stored receipts survive restarts.
- On a shared machine choose **Disconnect local API** to clear the saved
  token from that tab, then stop the CLI server with Ctrl+C.
- The published beta.4 is older than this source dashboard. **Avoid
  `atlas prune` on beta.4, including `--dry-run`.** See the
  [release audit](RELEASE_AUDIT.md) before upgrading.

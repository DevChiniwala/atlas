import { chromium, firefox, webkit } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { staticPreview } from "./static-preview.mjs";
const browserName = process.env.ATLAS_BROWSER || "chromium";
const engine = { chromium, firefox, webkit }[browserName];
if (!engine) throw Error("Unsupported browser");
const preview = await staticPreview();
const browser = await engine.launch({
  ...(browserName !== "chromium" ||
  process.env.ATLAS_BROWSER_CHANNEL === "bundled"
    ? {}
    : { channel: process.env.ATLAS_BROWSER_CHANNEL || "chrome" }),
  headless: true,
});
const checks = [];
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const receipt = {
    id: "durable",
    verdict: "FAIL",
    reason: "Combined contract fails",
    report: { classification: "CONTRACT_BREAK", candidate_tree_oid: "abc" },
    checks: [],
  };
  let submissions = 0;
  let jobMissing = false;
  let authDenied = false;
  let malformedJob = false;
  let rateLimited = false;
  let jobPolls = 0;
  let movedBranch = false;
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    let body = {};
    let status = 200;
    if (path.endsWith("/state"))
      body = {
        mode: "live",
        repository: { root: "/fixture/repository" },
        tasks: [],
        claims: [],
        events: [],
        receipts: [],
        graph: [],
      };
    else if (path.endsWith("/graph"))
      body = {
        sessions: [],
        changesets: [],
        symbols: [
          {
            id: "symbol1",
            changeset_id: "change1",
            snapshot: "left",
            path: "auth.ts",
            qualified_name: "AuthResponse",
            kind: "interface",
            signature_hash: "signature",
          },
        ],
        edges: [],
        decisions: [],
        stale_decisions: [],
      };
    else if (path.includes("/graph/")) status = 503;
    else if (path.endsWith("/branches"))
      body = {
        branches: [
          { ref: "refs/heads/agent/a", sha: movedBranch ? "new-head" : "aaa" },
          { ref: "refs/heads/agent/b", sha: "bbb" },
        ],
        truncated: false,
      };
    else if (path.endsWith("/preflight"))
      body = {
        classification: "CONTRACT_BREAK",
        gate: "FAIL",
        refs: ["refs/heads/agent/a", "refs/heads/agent/b"],
        base_sha: "base",
        input_shas: ["aaa", "bbb"],
        candidate_tree_oid: "ccc",
        evidence: {
          introduced: [
            {
              path: "consumer.ts",
              line: 4,
              column: 2,
              code: 2339,
              message: "Property userId does not exist on AuthResponse",
            },
          ],
          changes: [
            {
              name: "AuthResponse",
              path: "auth.ts",
              line: 1,
              side: "left",
              before: { userId: "string" },
              after: { subjectId: "string" },
              consumers: [
                { from: { path: "consumer.ts", line: 4, column: 2 } },
              ],
            },
          ],
          limitations: [],
        },
      };
    else if (path.endsWith("/policy"))
      body = {
        status: "valid",
        approved: false,
        policy_hash: "policy-fixture",
        image: "sha256:fixture",
        checks: [],
      };
    else if (path.endsWith("/receipts/durable")) body = receipt;
    else if (path.endsWith("/verify")) {
      submissions++;
      body = { id: "job1", state: "running" };
    } else if (path.endsWith("/jobs/job1")) {
      jobPolls++;
      body = malformedJob
        ? {
            id: "job1",
            state: "completed",
            receipt: { ...receipt, verdict: "PASS" },
          }
        : { id: "job1", state: "running" };
      if (rateLimited) status = 429;
      if (jobMissing) status = 404;
    } else status = 404;
    if (authDenied) status = 401;
    await route.fulfill({
      status,
      headers: status === 429 ? { "Retry-After": "5" } : {},
      contentType: "application/json",
      body: JSON.stringify(body),
    });
  });
  await page.goto(preview.url + "/dashboard/?keep=yes#token=fixture-only");
  await page.getByText("/fixture/repository", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Conflicts" }).click();
  await page
    .getByRole("heading", { name: "Inspect combined changes" })
    .waitFor();
  await page.locator("select").nth(0).selectOption("refs/heads/agent/a");
  await page.locator("select").nth(1).selectOption("refs/heads/agent/b");
  await page.getByRole("button", { name: "Run preflight" }).click();
  await page
    .getByRole("heading", { name: "CONTRACT_BREAK", exact: true })
    .waitFor();
  checks.push("real preflight contract rendered from mocked API");
  await page
    .getByText("Property userId does not exist on AuthResponse", {
      exact: true,
    })
    .waitFor();
  await page
    .getByText("AuthResponse / auth.ts:1 / left", { exact: true })
    .click();
  await page.getByText("consumer.ts:4:2", { exact: true }).waitFor();
  checks.push("structured diagnostics and cross-branch consumers rendered");
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    "live conflicts mobile overflow",
  );
  await page.screenshot({
    path: `docs/evidence/dashboard-conflicts-${browserName}-mobile.png`,
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  checks.push("live conflict evidence fits mobile viewport");
  await page.getByRole("button", { name: "Runs", exact: false }).click();
  await page.getByRole("button", { name: "Conflicts" }).click();
  await page
    .getByRole("heading", { name: "CONTRACT_BREAK", exact: true })
    .waitFor();
  checks.push("conflict investigation survives tab navigation");
  await page.locator("select").nth(0).selectOption("");
  assert.equal(
    await page
      .getByRole("heading", { name: "CONTRACT_BREAK", exact: true })
      .count(),
    0,
  );
  checks.push("selection change invalidates report");
  await page.locator("select").nth(0).selectOption("refs/heads/agent/a");
  await page.getByRole("button", { name: "Run preflight" }).click();
  await page
    .getByRole("heading", { name: "CONTRACT_BREAK", exact: true })
    .waitFor();
  movedBranch = true;
  await page.getByRole("button", { name: "Refresh branches" }).click();
  await page
    .getByText(
      "Branch heads changed. Run preflight again for the current commits.",
      { exact: true },
    )
    .waitFor();
  assert.equal(
    await page
      .getByRole("heading", { name: "CONTRACT_BREAK", exact: true })
      .count(),
    0,
  );
  checks.push("ref refresh invalidates stale commit evidence");
  await page.getByRole("button", { name: "Graph", exact: false }).click();
  await page
    .getByRole("button", {
      name: "Inspect AuthResponse in auth.ts",
      exact: true,
    })
    .click();
  await page
    .getByText("Affected sessions and verification coverage", { exact: true })
    .click();
  await page
    .getByText("Graph evidence returned 503", { exact: true })
    .waitFor();
  checks.push("graph query failure is visible without invented coverage");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByText("Policy hash:").waitFor();
  checks.push("actual policy projection rendered");
  await page
    .getByRole("button", { name: "Verification", exact: false })
    .first()
    .click();
  await page.getByLabel("Receipt ID", { exact: true }).fill("durable");
  await page.getByRole("button", { name: "Load receipt" }).click();
  await page.getByText("Combined contract fails", { exact: true }).waitFor();
  checks.push("durable receipt lookup");
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download receipt JSON" }).click();
  const download = await downloadEvent;
  assert.deepEqual(
    JSON.parse(fs.readFileSync(await download.path(), "utf8")),
    receipt,
  );
  checks.push("exported receipt matches fetched evidence");
  await page.reload();
  await page.getByText("Combined contract fails", { exact: true }).waitFor();
  checks.push(
    "receipt deep link restores selection and loads durable evidence",
  );
  await page.getByLabel("I approve executing the configured checks.").check();
  await page.getByRole("button", { name: "Verify candidate" }).click();
  await page.getByText("Job running").waitFor();
  await page.getByRole("button", { name: "Runs", exact: false }).click();
  await page
    .getByRole("button", { name: "Verification", exact: false })
    .first()
    .click();
  await page.getByText("Job running").waitFor();
  await page.reload();
  await page
    .getByRole("button", { name: "Verification", exact: false })
    .first()
    .click();
  await page.getByText("Job running").waitFor();
  assert.equal(submissions, 1);
  checks.push("job survives tab switch and reload without resubmission");
  malformedJob = true;
  await page.getByText("Invalid job response", { exact: false }).waitFor();
  assert.equal(
    await page.getByText("Job completed", { exact: false }).count(),
    0,
  );
  assert.equal(await page.locator(".badge.good").count(), 0);
  checks.push(
    "malformed passing job receipt cannot produce a verified display",
  );
  malformedJob = false;
  rateLimited = true;
  await page.getByText("Job status returned 429", { exact: false }).waitFor();
  const pollsAtLimit = jobPolls;
  await page.waitForTimeout(2000);
  assert.equal(jobPolls, pollsAtLimit);
  checks.push("rate-limited job polling honors Retry-After");
  rateLimited = false;
  jobMissing = true;
  await page.getByText("Job unavailable").waitFor();
  assert.equal(submissions, 1);
  checks.push("server restart stops job recovery without resubmission");
  authDenied = true;
  await page.getByRole("button", { name: "Retry connection" }).click();
  await page
    .getByText("Local API returned 401", { exact: false })
    .first()
    .waitFor();
  assert.equal(
    await page
      .getByText("LAB / DETERMINISTIC FIXTURE", { exact: true })
      .count(),
    0,
  );
  checks.push("expired authorization shows error without fixture fallback");
  await page.getByRole("button", { name: "Disconnect local API" }).click();
  await page
    .getByText("LAB / DETERMINISTIC FIXTURE", { exact: true })
    .waitFor();
  assert.equal(
    await page.getByText("/fixture/repository", { exact: true }).count(),
    0,
  );
  checks.push("disconnect removes live projection before fixture mode");
  assert.ok(page.url().includes("keep=yes"));
  assert.ok(!page.url().includes("#token"));
  checks.push("token fragment removed while preserving query");
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new Error("storage denied");
    };
    Storage.prototype.setItem = () => {
      throw new Error("storage denied");
    };
  });
  await page.goto(preview.url + "/");
  await page
    .getByRole("heading", {
      name: "Run parallel coding agents without breaking main.",
    })
    .waitFor();
  await page
    .getByRole("button", { name: "Toggle light and dark theme" })
    .first()
    .click();
  await page.waitForFunction(
    () => document.documentElement.dataset.theme === "light",
  );
  checks.push("theme works with blocked browser storage");
  assert.deepEqual(errors, []);
  fs.writeFileSync(
    `docs/evidence/dashboard-inspection-${browserName}.json`,
    JSON.stringify(
      {
        kind: "mocked API browser integration",
        browser: browserName,
        checks,
        errors,
      },
      null,
      2,
    ),
  );
  console.log(`${checks.length} dashboard inspection checks passed`);
} finally {
  await browser.close();
  await preview.close();
}

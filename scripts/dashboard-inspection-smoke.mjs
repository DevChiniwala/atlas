import { openSection, expectSample, sampleNotice } from './dashboard-controls.mjs';
import { chromium, firefox, webkit } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { staticPreview } from './static-preview.mjs';
const browserName = process.env.ATLAS_BROWSER || 'chromium';
const engine = { chromium, firefox, webkit }[browserName];
if (!engine) throw Error('Unsupported browser');
const preview = await staticPreview();
const browser = await engine.launch({
  ...(browserName !== 'chromium' || process.env.ATLAS_BROWSER_CHANNEL === 'bundled'
    ? {}
    : { channel: process.env.ATLAS_BROWSER_CHANNEL || 'chrome' }),
  headless: true,
});
const checks = [];
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const receipt = {
    id: 'durable',
    verdict: 'FAIL',
    reason: 'Combined contract fails',
    report: { classification: 'CONTRACT_BREAK', candidate_tree_oid: 'abc' },
    checks: [],
  };
  let submissions = 0;
  let jobMissing = false;
  let authDenied = false;
  let malformedJob = false;
  let rateLimited = false;
  let limitGraph = false;
  let changedAtStart = false;
  let jobPolls = 0;
  let movedBranch = false;
  let policyApproved = false;
  let policyVersion = 'a';
  let lastSubmission;
  const firstHead = 'a'.repeat(40),
    secondHead = 'b'.repeat(40);
  const policyChecks = [{ index: 0, timeout_seconds: 30, argument_count: 2 }];
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    let body = {};
    let status = 200;
    if (path.endsWith('/state'))
      body = {
        mode: 'live',
        repository: { root: '/fixture/repository' },
        tasks: [],
        claims: [Date.now() - 60000, Date.now() + 60000].map((expires_ms, i) => ({
          scope: 'file:' + i,
          agent: 'sample',
          state: 'active',
          epoch: 1,
          expires_ms,
        })),
        events: [],
        receipts: [],
        graph: [],
      };
    else if (path.endsWith('/graph'))
      body = {
        sessions: [],
        changesets: [],
        symbols: [
          {
            id: 'symbol1',
            changeset_id: 'change1',
            snapshot: 'left',
            path: 'auth.ts',
            qualified_name: 'AuthResponse',
            kind: 'interface',
            signature_hash: 'signature',
          },
        ],
        edges: [],
        decisions: [],
        stale_decisions: [],
      };
    else if (path.includes('/graph/')) status = 503;
    else if (path.endsWith('/branches'))
      body = {
        branches: [
          {
            ref: 'refs/heads/agent/a',
            sha: movedBranch ? 'e'.repeat(40) : firstHead,
          },
          { ref: 'refs/heads/agent/b', sha: secondHead },
        ],
        truncated: false,
      };
    else if (path.endsWith('/preflight'))
      body = {
        classification: 'CONTRACT_BREAK',
        gate: 'FAIL',
        refs: ['refs/heads/agent/a', 'refs/heads/agent/b'],
        base_sha: 'd'.repeat(40),
        input_shas: [firstHead, secondHead],
        candidate_tree_oid: 'c'.repeat(40),
        evidence: {
          introduced: [
            {
              path: 'consumer.ts',
              line: 4,
              column: 2,
              code: 2339,
              message: 'Property userId does not exist on AuthResponse',
            },
          ],
          changes: [
            {
              name: 'AuthResponse',
              path: 'auth.ts',
              line: 1,
              side: 'left',
              before: { userId: 'string' },
              after: { subjectId: 'string' },
              consumers: [{ from: { path: 'consumer.ts', line: 4, column: 2 } }],
            },
          ],
          limitations: [],
        },
      };
    else if (path.endsWith('/policy'))
      body = {
        status: 'valid',
        approved: policyApproved,
        policy_hash: policyVersion.repeat(64),
        image: 'sha256:' + 'e'.repeat(64),
        checks: policyChecks,
      };
    else if (path.endsWith('/receipts/durable')) body = receipt;
    else if (path.endsWith('/receipts/incomplete'))
      body = {
        ...receipt,
        id: 'incomplete',
        verdict: 'NOT_VERIFIED',
        reason: 'Required check unavailable',
        checks: [
          {
            name: 'build',
            status: 'NOT_VERIFIED',
            exit_code: -1,
            truncated: true,
            log: '<b id="unexpected-markup">untrusted</b>',
          },
        ],
      };
    else if (path.endsWith('/verify')) {
      lastSubmission = route.request().postDataJSON();
      submissions++;
      body = { id: changedAtStart ? 'job2' : 'job1', state: 'running' };
    } else if (path.endsWith('/jobs/job2')) {
      body = {
        id: 'job2',
        state: 'completed',
        receipt: {
          ...receipt,
          id: 'changed',
          verdict: 'PASS',
          policy_hash: 'c'.repeat(64),
          reason: 'Checks passed on a newer candidate',
          report: {
            classification: 'NO_DETECTED_CONFLICT',
            candidate_tree_oid: 'f'.repeat(40),
            input_shas: ['e'.repeat(40), secondHead],
            refs: ['refs/heads/agent/a', 'refs/heads/agent/b'],
          },
          checks: [{ name: 'build', status: 'PASS', exit_code: 0, log: '' }],
        },
      };
    } else if (path.endsWith('/jobs/job1')) {
      jobPolls++;
      body = malformedJob
        ? {
            id: 'job1',
            state: 'completed',
            receipt: {
              ...receipt,
              verdict: 'PASS',
              report: {
                classification: 'NO_DETECTED_CONFLICT',
                candidate_tree_oid: 'a'.repeat(40),
                input_shas: [firstHead, secondHead],
              },
              checks: [{ name: 'build', status: 'PASS', exit_code: 1, log: '' }],
            },
          }
        : { id: 'job1', state: 'running' };
      if (rateLimited) status = 429;
      if (jobMissing) status = 404;
    } else status = 404;
    const graphLimited = limitGraph && path.endsWith('/graph');
    if (graphLimited) status = 429;
    if (authDenied) status = 401;
    await route.fulfill({
      status,
      headers: status === 429 ? { 'Retry-After': graphLimited ? '60' : '5' } : {},
      contentType: 'application/json',
      body: JSON.stringify(body),
    });
  });
  await page.goto(preview.url + '/dashboard/?keep=yes#token=fixture-only');
  await page.getByText('/fixture/repository', { exact: true }).waitFor();
  assert.equal(
    await page
      .locator('.stats > div')
      .filter({ hasText: 'Active claims' })
      .locator('strong')
      .innerText(),
    '1',
  );
  await page.getByRole('button', { name: 'Inspect branches' }).click();
  checks.push('expired leases are excluded and an empty workspace leads to inspection');
  await page.getByRole('heading', { name: 'Inspect combined changes' }).waitFor();
  await page.locator('select').nth(0).selectOption('refs/heads/agent/a');
  await page.locator('select').nth(1).selectOption('refs/heads/agent/b');
  await page.getByRole('button', { name: 'Run preflight' }).click();
  await page.getByRole('heading', { name: 'CONTRACT_BREAK', exact: true }).waitFor();
  checks.push('real preflight contract rendered from mocked API');
  await page
    .getByText('Property userId does not exist on AuthResponse', {
      exact: true,
    })
    .waitFor();
  await page.getByText('AuthResponse / auth.ts:1 / left', { exact: true }).click();
  await page.getByText('consumer.ts:4:2', { exact: true }).waitFor();
  checks.push('structured diagnostics and cross-branch consumers rendered');
  const filter = page.getByRole('searchbox', { name: 'Filter diagnostics' });
  await filter.fill('TS9999');
  await page.getByText('No diagnostics match this filter.').waitFor();
  await filter.fill('ts2339');
  await page.getByText('Property userId does not exist on AuthResponse', { exact: true }).waitFor();
  await filter.clear();
  const commits = page.getByText('Base, input commits and candidate tree');
  await commits.click();
  await page.getByText(firstHead, { exact: true }).waitFor();
  await commits.click();
  checks.push('diagnostics searchable by TS code with exact commit evidence on demand');
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    'live conflicts mobile overflow',
  );
  await page.screenshot({
    path: `docs/evidence/dashboard-conflicts-${browserName}-mobile.png`,
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  checks.push('live conflict evidence fits mobile viewport');
  await openSection(page, 'Runs');
  await openSection(page, 'Conflicts');
  await page.getByRole('heading', { name: 'CONTRACT_BREAK', exact: true }).waitFor();
  checks.push('conflict investigation survives tab navigation');
  await page.locator('select').nth(0).selectOption('');
  assert.equal(await page.getByRole('heading', { name: 'CONTRACT_BREAK', exact: true }).count(), 0);
  checks.push('selection change invalidates report');
  await page.locator('select').nth(0).selectOption('refs/heads/agent/a');
  await page.getByRole('button', { name: 'Run preflight' }).click();
  await page.getByRole('heading', { name: 'CONTRACT_BREAK', exact: true }).waitFor();
  const review = page.getByRole('button', { name: 'Review these branches' });
  const approve = page.getByRole('checkbox', {
    name: 'I approve executing the configured checks.',
  });
  const verify = page.getByRole('button', { name: 'Verify candidate' });
  const left = page.getByRole('textbox', { name: 'Left branch' });
  const right = page.getByRole('textbox', { name: 'Right branch' });
  await review.press('Enter');
  await page.getByText('Review and approve the policy in the CLI first.').waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'verify-heading');
  assert.equal(await left.inputValue(), 'refs/heads/agent/a');
  assert.equal(await right.inputValue(), 'refs/heads/agent/b');
  assert.equal(await approve.isDisabled(), true);
  assert.equal(submissions, 0);
  checks.push('keyboard branch review loads the selected pair and requires local policy approval');
  policyApproved = true;
  await page.getByRole('button', { name: 'Check again' }).click();
  await approve.check();
  await right.fill('agent/c');
  assert.equal(await approve.isChecked(), false);
  assert.equal(await verify.isDisabled(), true);
  await right.fill('agent/a');
  await page.getByText('Choose two different local branches.').waitFor();
  assert.equal(await approve.isDisabled(), true);
  checks.push('changed inputs reset approval and aliases of one branch are blocked');
  await right.fill('agent/b');
  await approve.check();
  policyVersion = 'b';
  await verify.click();
  await page.getByText('Policy changed.', { exact: false }).waitFor();
  assert.equal(submissions, 0);
  assert.equal(await approve.isChecked(), false);
  checks.push('changed policy stops the request before execution');
  await openSection(page, 'Conflicts');
  await review.click();
  await approve.check();
  await page.setViewportSize({ width: 320, height: 760 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.setViewportSize({ width: 1440, height: 1000 });
  checks.push('review and one-run controls fit at 320px');
  movedBranch = true;
  await verify.click();
  await page
    .getByText('Branch heads changed. No verification was submitted.', {
      exact: false,
    })
    .waitFor();
  assert.equal(submissions, 0);
  assert.equal(await approve.isChecked(), false);
  assert.equal(await approve.isDisabled(), true);
  checks.push('a moved inspected head clears consent and sends no verification');
  await openSection(page, 'Conflicts');
  await page.getByRole('button', { name: 'Refresh branches' }).click();
  await page
    .getByText('Branch heads changed. Run preflight again for the current commits.', {
      exact: true,
    })
    .waitFor();
  assert.equal(await page.getByRole('heading', { name: 'CONTRACT_BREAK', exact: true }).count(), 0);
  checks.push('ref refresh invalidates stale commit evidence');
  await openSection(page, 'Graph');
  await page
    .getByRole('button', {
      name: 'Inspect AuthResponse in auth.ts',
      exact: true,
    })
    .click();
  await page.getByText('Affected sessions and verification coverage', { exact: true }).click();
  await page.getByText('Graph evidence returned 503', { exact: true }).waitFor();
  checks.push('graph query failure is visible without invented coverage');
  await openSection(page, 'Settings');
  await page.getByText('Policy hash:').waitFor();
  checks.push('actual policy projection rendered');
  await openSection(page, 'Verification');
  await page.getByLabel('Receipt ID', { exact: true }).fill('incomplete');
  await page.getByRole('button', { name: 'Load receipt' }).click();
  await page.getByText('Required check unavailable', { exact: true }).waitFor();
  await page.getByText('Log truncated.', { exact: false }).waitFor();
  assert.equal(await page.locator('.badge.atlas-unverified').count(), 1);
  assert.equal(await page.locator('#unexpected-markup').count(), 0);
  assert.equal(await page.locator('.badge.good').count(), 0);
  checks.push('incomplete evidence is distinct from failure and untrusted logs render as text');
  await page.getByLabel('Receipt ID', { exact: true }).fill('durable');
  await page.getByRole('button', { name: 'Load receipt' }).click();
  await page.getByText('Combined contract fails', { exact: true }).waitFor();
  checks.push('durable receipt lookup');
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download receipt JSON' }).click();
  const download = await downloadEvent;
  assert.deepEqual(JSON.parse(fs.readFileSync(await download.path(), 'utf8')), receipt);
  checks.push('exported receipt matches fetched evidence');
  await page.reload();
  await page.getByText('Combined contract fails', { exact: true }).waitFor();
  checks.push('receipt deep link restores selection and loads durable evidence');
  await left.fill('agent/a');
  await right.fill('agent/b');
  await page.getByLabel('I approve executing the configured checks.').check();
  await page.getByRole('button', { name: 'Verify candidate' }).click();
  await page.getByText('Job running').waitFor();
  assert.deepEqual(lastSubmission, {
    left: 'agent/a',
    right: 'agent/b',
    approved: true,
  });
  assert.equal(await approve.isChecked(), false);
  assert.equal(await approve.isDisabled(), true);
  checks.push('exact Go request shape and one-use approval');
  await openSection(page, 'Runs');
  await openSection(page, 'Verification');
  await page.getByText('Job running').waitFor();
  await page.reload();
  await openSection(page, 'Verification');
  await page.getByText('Job running').waitFor();
  assert.equal(submissions, 1);
  checks.push('job survives tab switch and reload without resubmission');
  // Simulate a hidden tab for longer than the projection intervals. The
  // outstanding job must still recover, without any new state or graph reads.
  const reads = { state: 0, graph: 0 };
  page.on('request', (request) => {
    const key = new URL(request.url()).pathname.match(/^\/api\/v1\/(state|graph)$/)?.[1];
    if (key) reads[key]++;
  });
  const setHidden = (value) =>
    page.evaluate((hidden) => {
      if (hidden) Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      else delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    }, value);
  await setHidden(true);
  const atHide = { ...reads };
  malformedJob = true;
  await page.getByText('Invalid job response', { exact: false }).waitFor();
  assert.equal(await page.getByText('Job completed', { exact: false }).count(), 0);
  assert.equal(await page.locator('.badge.good').count(), 0);
  checks.push('malformed passing job receipt cannot produce a verified display');
  malformedJob = false;
  rateLimited = true;
  await page.getByText('Job status returned 429', { exact: false }).waitFor();
  const pollsAtLimit = jobPolls;
  await page.waitForTimeout(2000);
  assert.equal(jobPolls, pollsAtLimit);
  checks.push('rate-limited job polling honors Retry-After');
  rateLimited = false;
  jobMissing = true;
  await page.getByText('Job unavailable').waitFor();
  assert.equal(submissions, 1);
  checks.push('server restart stops job recovery without resubmission');
  assert.deepEqual(reads, atHide);
  await Promise.all([
    page.waitForResponse((r) => r.url().endsWith('/api/v1/state')),
    page.waitForResponse((r) => r.url().endsWith('/api/v1/graph')),
    setHidden(false),
  ]);
  assert.deepEqual(reads, { state: atHide.state + 1, graph: atHide.graph + 1 });
  checks.push(
    'simulated hidden tab pauses ledger and graph reads while jobs recover, then refreshes once',
  );
  movedBranch = false;
  changedAtStart = true;
  await openSection(page, 'Conflicts');
  await page.getByRole('button', { name: 'Refresh branches' }).click();
  await page.getByRole('button', { name: 'Refresh branches' }).waitFor();
  await page.locator('select').nth(0).selectOption('refs/heads/agent/a');
  await page.locator('select').nth(1).selectOption('refs/heads/agent/b');
  await page.getByRole('button', { name: 'Run preflight' }).click();
  await review.click();
  await approve.check();
  await verify.click();
  await page.getByText('The receipt covers different commits', { exact: false }).waitFor();
  await page.getByText('The recorded policy differs', { exact: false }).waitFor();
  assert.equal(await approve.isDisabled(), true);
  assert.equal(submissions, 2);
  checks.push('post-submit candidate and policy drift stay visible even when the new job passes');
  limitGraph = true;
  await openSection(page, 'Runs');
  await page.getByRole('button', { name: 'Refresh now' }).click();
  await page.getByText('Previously loaded graph data may be stale.', { exact: false }).waitFor();
  const beforeRetry = reads.graph;
  await Promise.all([
    page.waitForResponse((r) => r.url().endsWith('/api/v1/state')),
    page.getByRole('button', { name: 'Retry connection' }).click(),
  ]);
  assert.equal(reads.graph, beforeRetry);
  checks.push('retry refreshes the ledger without bypassing graph Retry-After');
  authDenied = true;
  await page.getByRole('button', { name: /Refresh now|Retry connection/ }).click();
  await page.getByText('Local API returned 401', { exact: false }).first().waitFor();
  assert.equal(await sampleNotice(page).count(), 0);
  await page.getByText('Connection interrupted', { exact: true }).waitFor();
  checks.push('expired authorization shows error without fixture fallback');
  await page.getByRole('button', { name: 'Disconnect local API' }).click();
  await expectSample(page);
  assert.equal(await page.getByText('/fixture/repository', { exact: true }).count(), 0);
  checks.push('disconnect removes live projection before fixture mode');
  assert.ok(page.url().includes('keep=yes'));
  assert.ok(!page.url().includes('#token'));
  checks.push('token fragment removed while preserving query');
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new Error('storage denied');
    };
    Storage.prototype.setItem = () => {
      throw new Error('storage denied');
    };
  });
  await page.goto(preview.url + '/');
  await page
    .getByRole('heading', {
      name: /Parallel agents\.\s*One verified result\./,
    })
    .waitFor();
  await page.getByRole('button', { name: 'Toggle light and dark theme' }).first().click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'light');
  checks.push('theme works with blocked browser storage');
  assert.deepEqual(errors, []);
  fs.writeFileSync(
    `docs/evidence/dashboard-inspection-${browserName}.json`,
    JSON.stringify(
      {
        kind: 'mocked API browser integration',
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

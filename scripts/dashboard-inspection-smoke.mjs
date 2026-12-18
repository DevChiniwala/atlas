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
  let showHistory = false;
  const longReceipt = {
    ...receipt,
    report: {
      ...receipt.report,
      refs: ['refs/heads/' + 'x'.repeat(180), 'refs/heads/agent/right'],
      input_shas: ['b'.repeat(40), 'd'.repeat(40)],
      candidate_tree_oid: 'a'.repeat(64),
    },
    reason: '<img src=x onerror=alert(1)>',
  };
  let submissions = 0;
  let jobMissing = false;
  let authDenied = false;
  let malformedJob = false;
  let rateLimited = false;
  let limitGraph = false;
  let changedAtStart = false;
  let jobPolls = 0;
  let coverageMode = 'offline';
  let queries = 0;
  const history = Array.from({ length: 75 }, (_, i) => i);
  const graph = {
    sessions: history.map((i) => ({
      id: 'session-' + i,
      agent: i === 74 ? 'codex' : 'fixture',
      branch_ref: 'refs/heads/topic-' + i,
      status: 'completed',
      started_at: '2026-11-20T00:00:00Z',
    })),
    changesets: history.map((i) => ({
      id: 'change-' + i,
      session_id: 'session-' + i,
      receipt_id: i === 74 ? 'durable' : 'record-' + i,
      base_sha: 'd'.repeat(40),
      head_sha: firstHeadValue(i),
      candidate_sha: 'c'.repeat(40),
      created_at: '2026-11-20T00:00:00Z',
    })),
    symbols: history.map((i) => ({
      id: 'symbol-' + i,
      changeset_id: 'change-' + i,
      snapshot: 'left',
      path: i === 74 ? 'auth.ts' : 'caller-' + i + '.ts',
      qualified_name: i === 74 ? 'AuthResponse' : 'Consumer' + i,
      kind: 'interface',
      signature_hash: 'signature',
      commit_sha: firstHeadValue(i),
    })),
    edges: [
      {
        id: 'caller-edge',
        from_symbol_id: 'symbol-0',
        to_symbol_id: 'symbol-74',
        edge_kind: 'reference',
        confidence: 'compiler-bound',
      },
    ],
    decisions: [],
    stale_decisions: [],
  };
  function firstHeadValue(i) {
    return (i + 1).toString(16).padStart(40, '0');
  }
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
        receipts: showHistory ? [longReceipt] : [],
        graph: [],
      };
    else if (path.endsWith('/graph')) body = graph;
    else if (path.endsWith('/graph/affected')) {
      queries++;
      body = {
        affected: [
          {
            session_id: 'observed',
            agent: 'codex',
            branch_ref: 'refs/heads/active',
            symbols: ['ActiveLoginPage'],
          },
        ],
      };
    } else if (path.endsWith('/graph/coverage')) {
      queries++;
      if (coverageMode === 'offline') status = 503;
      else if (coverageMode === 'invalid')
        body = {
          coverage: [
            { receipt_id: '../bad', changeset_id: 'bad', symbol_count: -1, edge_count: 1 },
          ],
        };
      else
        body = {
          coverage: [
            { receipt_id: 'covered', changeset_id: 'prior', symbol_count: 3, edge_count: 2 },
          ],
        };
    } else if (path.endsWith('/receipts/covered')) {
      body = {
        ...receipt,
        id: 'covered',
        verdict: 'PASS',
        reason: 'Successful earlier candidate',
        policy_hash: 'a'.repeat(64),
        report: {
          classification: 'NO_DETECTED_CONFLICT',
          input_shas: [firstHead, secondHead],
          candidate_tree_oid: 'c'.repeat(40),
        },
        checks: [{ name: 'typecheck', status: 'PASS', exit_code: 0, log: '' }],
      };
    } else if (path.endsWith('/branches'))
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
  await page.getByRole('button', { name: /Active claims/ }).click();
  const leases = page.getByRole('region', { name: 'Active claims' });
  await leases.getByText('file:1', { exact: true }).waitFor();
  assert.equal(await leases.getByText('file:0', { exact: true }).count(), 0);
  await leases.getByText('sample · Epoch 1', { exact: true }).waitFor();
  assert.equal(await leases.locator('time').count(), 1);
  await openSection(page, 'Overview');
  assert.equal(new URL(page.url()).searchParams.get('keep'), 'yes');
  assert.equal(new URL(page.url()).hash, '');
  checks.push('active claim links expose the unexpired scope, holder, epoch and expiry only');
  await page.getByRole('button', { name: 'Inspect branches' }).click();
  checks.push('expired leases are excluded and an empty workspace leads to inspection');
  showHistory = true;
  await openSection(page, 'Overview');
  await page.getByRole('button', { name: 'Refresh now' }).click();
  await page.setViewportSize({ width: 320, height: 800 });
  await page.getByRole('searchbox', { name: 'Search receipts' }).fill('bbbbbbbb');
  const selectedHistory = page.getByRole('region', { name: 'Selected receipt' });
  await selectedHistory.getByText(longReceipt.reason, { exact: true }).waitFor();
  assert.equal(await selectedHistory.locator('img').count(), 0);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.locator('.receipt-row').click();
  await page.waitForFunction(() => document.activeElement?.classList.contains('result-inspector'));
  await selectedHistory.getByRole('button', { name: 'Open in Verification' }).click();
  await page.getByText('Combined contract fails', { exact: true }).waitFor();
  assert.equal(new URL(page.url()).searchParams.get('receipt'), 'durable');
  assert.equal(submissions, 0);
  showHistory = false;
  await page.setViewportSize({ width: 1280, height: 800 });
  await openSection(page, 'Conflicts');
  await page.getByRole('button', { name: 'Refresh now' }).click();
  await page.locator('.receipt-row').waitFor({ state: 'detached' });
  checks.push(
    'mobile history filters by commit, escapes evidence and opens an exact receipt without execution',
  );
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
  await page.getByText('atlas config explain --text', { exact: true }).waitFor();
  assert.equal(
    await page.getByRole('link', { name: 'Setup guide' }).getAttribute('href'),
    '/docs/cli/#verification-setup',
  );
  assert.equal(submissions, 0);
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
  const canvas = page.getByRole('group', { name: 'Contract dependencies' });
  assert.equal(await canvas.locator('.contract-node').count(), 12);
  assert.equal(await canvas.locator('path[marker-end]').count(), 0);
  await page.setViewportSize({ width: 320, height: 820 });
  await page.waitForFunction(() => {
    const box = document.querySelector('.graph-scroll');
    return box && box.scrollWidth <= box.clientWidth;
  });
  const tiles = await canvas.locator('.contract-node').evaluateAll((nodes) =>
    nodes.map((n) => ({
      label: n.getAttribute('aria-label'),
      x: n.offsetLeft,
      y: n.offsetTop,
      bottom: n.offsetTop + n.offsetHeight,
    })),
  );
  assert.match(tiles[0].label, /^Inspect agent session codex session-74$/);
  assert.match(tiles[1].label, /^Inspect AuthResponse in auth.ts$/);
  assert.ok(
    tiles.every((tile, i) => !i || (tile.x === tiles[0].x && tile.y >= tiles[i - 1].bottom)),
  );
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.waitForFunction(
    () =>
      new Set([...document.querySelectorAll('.contract-node')].map((n) => n.offsetLeft)).size === 3,
  );
  checks.push(
    'paired session and symbol nodes reflow without overlap or horizontal scrolling at 320px',
  );
  await page.getByText('Contracts 1–6 of 75', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Consumer0 / caller-0.ts / left', exact: true }).click();
  await page.getByRole('heading', { name: 'Consumer0', exact: true }).waitFor();
  await page.getByText('Contracts 73–75 of 75', { exact: true }).waitFor();
  assert.equal(
    await page.getByRole('button', { name: 'Next contracts', exact: true }).isDisabled(),
    true,
  );
  await page.getByRole('button', { name: 'Previous contracts', exact: true }).click();
  await page.getByText('Contracts 67–72 of 75', { exact: true }).waitFor();
  const table = page.getByText('Accessible graph table and provenance', { exact: true });
  await table.click();
  await page.getByRole('button', { name: 'Next inventory', exact: true }).click();
  await page.getByText('Inventory 21–40 of 75', { exact: true }).waitFor();
  await table.click();
  await page.getByRole('searchbox', { name: 'Filter contracts' }).fill('durable');
  await page.getByRole('button', { name: 'Inspect AuthResponse in auth.ts', exact: true }).click();
  assert.equal(await canvas.locator('.contract-node').count(), 2);
  assert.equal(queries, 0);
  checks.push(
    '75 contracts page correctly, cross-page dependencies remain navigable, and receipt filters constrain the canvas',
  );
  await page.getByText('Affected sessions and verification coverage', { exact: true }).click();
  await page.getByText('Graph evidence returned 503', { exact: true }).waitFor();
  await page.getByText('ActiveLoginPage', { exact: true }).waitFor();
  checks.push('graph query failure preserves affected sessions without invented coverage');
  coverageMode = 'invalid';
  const refresh = page.getByRole('button', { name: 'Refresh evidence' });
  await refresh.click();
  await page.getByText('Invalid graph evidence', { exact: true }).waitFor();
  assert.equal(await page.getByText('../bad', { exact: true }).count(), 0);
  coverageMode = 'valid';
  await refresh.click();
  await page.getByRole('button', { name: 'Open receipt covered' }).click();
  await page.getByText('Successful earlier candidate', { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'lookup-heading');
  assert.equal(new URL(page.url()).searchParams.get('receipt'), 'covered');
  assert.equal(submissions, 0);
  checks.push(
    'valid coverage opens the exact historical receipt by ID after rejecting invalid evidence',
  );
  await openSection(page, 'Runs');
  await page.getByRole('button', { name: 'Next sessions', exact: true }).click();
  await page.getByText('Sessions 11–20 of 75', { exact: true }).waitFor();
  await page.getByRole('searchbox', { name: 'Filter sessions' }).fill('durable');
  await page.getByText('refs/heads/topic-74', { exact: true }).click();
  await page.getByRole('button', { name: 'Open receipt durable', exact: true }).click();
  await page.getByText('Combined contract fails', { exact: true }).waitFor();
  assert.equal(new URL(page.url()).searchParams.get('receipt'), 'durable');
  assert.equal(await page.getByText('Successful earlier candidate', { exact: true }).count(), 0);
  assert.equal(submissions, 0);
  checks.push('filtered session opens its exact receipt without carrying over the earlier verdict');
  await openSection(page, 'Settings');
  await page.getByText('Policy hash:').waitFor();
  await page.getByText('atlas config explain --text', { exact: true }).waitFor();
  checks.push('policy details and the unapproved form link to read-only setup without submission');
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
      name: /Agents pass alone\.\s*Atlas proves they pass together\./,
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

import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';

const root = path.resolve(import.meta.dirname, '..');
const packageRoot = process.env.ATLAS_TEST_PACKAGE_ROOT;
const binary = path.join(packageRoot ? path.resolve(packageRoot) : root, 'bin', process.platform === 'win32' ? 'atlas.exe' : 'atlas');
const oid = /^[0-9a-f]{40}([0-9a-f]{24})?$/;
const digest = /^[0-9a-f]{64}$/;
const id = /^[A-Za-z0-9_-]{1,128}$/;

function environment() {
  return Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) =>
        !/^(ATLAS_|GIT_|NODE_OPTIONS$|NODE_PATH$|GH_TOKEN$|GITHUB_TOKEN$|OPENAI_API_KEY$|ANTHROPIC_API_KEY$|CODEX_ACCESS_TOKEN$)/i.test(
          key,
        ),
    ),
  );
}

function run(command, args, env = environment()) {
  const result = spawnSync(command, args, {
    cwd: root,
    env,
    windowsHide: true,
    encoding: 'utf8',
    timeout: 300000,
    maxBuffer: 16 << 20,
  });
  // Never put a diagnostic, path or dashboard credential into a CI error.
  if (result.status !== 0)
    throw Error('Dashboard fixture command failed. Check the build and selected fixture.');
  return result.stdout;
}

function readReceipt(directory, receiptID) {
  assert.ok(typeof receiptID === 'string' && id.test(receiptID), 'Invalid receipt ID');
  return JSON.parse(run(binary, ['--repo', directory, 'receipt', 'show', receiptID]));
}

function requirePass(r) {
  assert.ok(
    r &&
      r.verdict === 'PASS' &&
      typeof r.id === 'string' &&
      id.test(r.id) &&
      digest.test(r.receipt_hash),
    'Expected a passing receipt with an identity and digest',
  );
  assert.ok(
    r.report?.classification === 'NO_DETECTED_CONFLICT' &&
      oid.test(r.report.candidate_tree_oid) &&
      Array.isArray(r.report.input_shas) &&
      r.report.input_shas.length === 2 &&
      r.report.input_shas.every((sha) => oid.test(sha)),
    'Incomplete candidate identity',
  );
  assert.ok(
    isDeepStrictEqual(r.report.refs, ['refs/heads/agent/a', 'refs/heads/agent/b']),
    'Wrong branch pair',
  );
  assert.ok(
    digest.test(r.policy_hash) && /^sha256:[0-9a-f]{64}$/.test(r.executor_image_digest),
    'Missing policy or image digest',
  );
  assert.ok(
    Array.isArray(r.checks) &&
      r.checks.length > 0 &&
      r.checks.every(
        (c) =>
          typeof c.name === 'string' &&
          c.name.length > 0 &&
          Array.isArray(c.argv) &&
          c.argv.length > 0 &&
          c.status === 'PASS' &&
          c.exit_code === 0,
      ),
    'Required check did not pass',
  );
}

// A completed job can carry a failed or incomplete receipt. Only a fresh PASS
// matching the approved fixture and re-read from the ledger proves this flow.
export function checkBrowserReceipt(expected, job, saved) {
  requirePass(expected);
  assert.equal(job?.state, 'completed');
  const actual = job.receipt;
  requirePass(actual);
  assert.notEqual(actual.id, expected.id, 'The browser must run a new verification');
  assert.equal(actual.report.candidate_tree_oid, expected.report.candidate_tree_oid);
  assert.deepEqual(actual.report.input_shas, expected.report.input_shas);
  assert.equal(actual.target_ref, 'refs/heads/atlas/staging');
  assert.equal(actual.target_old_sha, '');
  assert.equal(actual.policy_hash, expected.policy_hash);
  assert.equal(actual.executor_image_digest, expected.executor_image_digest);
  assert.equal(actual.checks.length, expected.checks.length);
  assert.ok(
    actual.checks.every(
      (check, i) =>
        check.name === expected.checks[i].name &&
        isDeepStrictEqual(check.argv, expected.checks[i].argv),
    ),
    'Check names or arguments changed',
  );
  assert.ok(
    saved?.id === actual.id &&
      saved.receipt_hash === actual.receipt_hash &&
      isDeepStrictEqual(saved, actual),
    'The saved receipt differs from this job',
  );
  return {
    verdict: actual.verdict,
    checks: actual.checks.length,
    candidate_tree_oid: actual.report.candidate_tree_oid,
    input_shas: actual.report.input_shas,
    policy_hash: actual.policy_hash,
    receipt_hash: actual.receipt_hash,
  };
}

// The source demo has already exercised landing. Reusing its staging tip
// would block another verification before the first required check. Copy
// only the two immutable local branch tips into a new, empty ledger.
function replayInputs(temporary, source, expected, approved) {
  const project = path.join(temporary, 'review');
  fs.mkdirSync(project);
  const env = {
    ...environment(),
    GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : os.devNull,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_NO_LAZY_FETCH: '1',
    GIT_NO_REPLACE_OBJECTS: '1',
    GIT_TERMINAL_PROMPT: '0',
  };
  const git = (...args) =>
    run(
      'git',
      [
        '-C',
        project,
        '-c',
        'protocol.allow=never',
        '-c',
        'protocol.file.allow=always',
        '-c',
        'core.hooksPath=' + env.GIT_CONFIG_GLOBAL,
        ...args,
      ],
      env,
    );
  const refs = ['refs/heads/agent/a', 'refs/heads/agent/b'];
  assert.ok(isDeepStrictEqual(expected.report.refs, refs));
  const format = expected.report.input_shas[0].length === 64 ? 'sha256' : 'sha1';
  git('init', '--template=', '--object-format=' + format, '-b', 'review');
  git(
    'fetch',
    '--no-tags',
    '--no-recurse-submodules',
    '--no-write-fetch-head',
    source,
    ...refs.map((ref) => ref + ':' + ref),
  );
  const rows = refs.map((ref, i) => ref + ' ' + expected.report.input_shas[i]);
  assert.deepEqual(
    git('for-each-ref', '--sort=refname', '--format=%(refname) %(objectname)')
      .trim()
      .split(/\r?\n/),
    rows,
    'Expected only the original two branch commits and no staging ref',
  );
  run(binary, ['--repo', project, 'init']);
  if (approved) {
    // Reapprove only the fingerprint checked on the explicit source. Never
    // copy a ledger, existing receipt, session token or previously landed ref.
    const policy = path.join(source, '.atlas', 'config.json');
    const info = fs.lstatSync(policy);
    assert.ok(info.isFile() && info.size <= 65536);
    fs.copyFileSync(policy, path.join(project, '.atlas', 'config.json'));
    run(binary, [
      '--repo',
      project,
      'config',
      'approve',
      '--expect',
      expected.policy_hash,
      '--accept-execution',
    ]);
  }
  return project;
}

function prepare(temporary, explicit, approve) {
  const file = explicit ? path.resolve(root, explicit) : path.join(temporary, 'evidence.json');
  if (!explicit) {
    // A checkout must never inherit someone else's recorded repository path.
    run(process.execPath, ['scripts/demo.mjs'], {
      ...environment(),
      TMP: temporary,
      TEMP: temporary,
      TMPDIR: temporary,
      ATLAS_EVIDENCE_FILE: file,
    });
  }
  const evidence = JSON.parse(fs.readFileSync(file, 'utf8'));
  const compatible = evidence.evidence?.find((item) => item.fixture === 'compatible');
  if (!compatible?.directory) throw Error('Expected a compatible ATLAS demo fixture');
  const directory = fs.realpathSync(compatible.directory);
  const parent = explicit ? fs.realpathSync(os.tmpdir()) : temporary;
  assert.ok(
    path.dirname(directory) === parent &&
      /^atlas-demo-[A-Za-z0-9]+$/.test(path.basename(directory)),
    'Use a fresh temporary repository created by the ATLAS demo',
  );
  const expected = readReceipt(directory, compatible.receipt?.id);
  assert.equal(
    expected.receipt_hash,
    compatible.receipt?.receipt_hash,
    'The demo receipt has changed',
  );
  if (approve) {
    requirePass(expected);
    assert.equal(expected.executor_image_digest, evidence.image);
    const config = JSON.parse(run(binary, ['--repo', directory, 'config', 'explain']));
    assert.equal(config.approval, 'approved');
    assert.equal(config.image_status, 'present');
    assert.equal(config.policy_hash, expected.policy_hash);
  } else if (!explicit) {
    assert.equal(evidence.image, null);
    assert.equal(expected.verdict, 'NOT_VERIFIED');
  }
  return { directory: replayInputs(temporary, directory, expected, approve), expected };
}

export async function openDashboard({ requireVerified = false } = {}) {
  const explicit = process.env.ATLAS_DEMO_EVIDENCE;
  if (requireVerified && !explicit)
    throw Error('Set ATLAS_DEMO_EVIDENCE to a fresh approved demo report');
  const parent = fs.realpathSync(os.tmpdir());
  const temporary = fs.mkdtempSync(path.join(parent, 'atlas-web-check-'));
  let server, closed;
  async function close() {
    if (server) {
      server.kill();
      await closed;
    }
    const real = fs.realpathSync(temporary);
    assert.ok(
      real === temporary &&
        path.dirname(real) === parent &&
        path.basename(real).startsWith('atlas-web-check-'),
    );
    fs.rmSync(real, { recursive: true, force: true, maxRetries: 3 });
  }
  try {
    const { directory, expected } = prepare(temporary, explicit, requireVerified);
    const output = process.env.ATLAS_WEB_SMOKE_OUTPUT
      ? path.resolve(process.env.ATLAS_WEB_SMOKE_OUTPUT)
      : path.join(root, process.env.GITHUB_ACTIONS === 'true' ? 'docs/evidence' : 'dist/browser-smoke');
    fs.mkdirSync(output, { recursive: true });
    server = spawn(binary, ['--repo', directory, 'open'], {
      cwd: root,
      windowsHide: true,
      env: { ...environment(), ATLAS_DASHBOARD_PORT: '0' },
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    closed = new Promise((resolve) => server.once('close', resolve));
    const url = await new Promise((resolve, reject) => {
      const fail = () => {
        clearTimeout(timer);
        reject(Error('Dashboard failed to start'));
      };
      const timer = setTimeout(fail, 15000);
      let data = '';
      server.once('error', fail);
      server.once('exit', fail);
      server.stdout.on('data', (chunk) => {
        data += chunk;
        if (data.length > 4096) return fail();
        const match = data.match(
          /http:\/\/127\.0\.0\.1:\d+\/dashboard\/#token=[A-Za-z0-9_-]+(?=\s)/,
        );
        if (match) {
          clearTimeout(timer);
          resolve(match[0]);
        }
      });
    });
    return {
      url,
      output,
      approved: requireVerified,
      mode: requireVerified ? 'approved-demo' : explicit ? 'read-only-demo' : 'fresh-offline',
      close,
      verify: (job) => checkBrowserReceipt(expected, job, readReceipt(directory, job?.receipt?.id)),
    };
  } catch (error) {
    await close();
    throw error;
  }
}

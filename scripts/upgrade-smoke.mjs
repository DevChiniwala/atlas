// Offline upgrade rehearsal. Only a pinned native beta.4 archive can supply
// the old executable. Neither binary is pointed at a developer's repository.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import Ajv from 'ajv';

const root = path.resolve(import.meta.dirname, '..');
const baseline = JSON.parse(
  fs.readFileSync(path.join(root, 'docs/evidence/beta4-release-verification.json'), 'utf8'),
);
const windows = process.platform === 'win32';
const target =
  (windows ? 'windows' : process.platform) +
  '-' +
  (process.arch === 'x64' ? 'amd64' : process.arch);
const expected = baseline.assets.find(
  (a) => a.name === 'atlas-0.1.0-beta.4-' + target + (windows ? '.zip' : '.tar.gz'),
);
assert.ok(
  expected?.attestation_verified && baseline.completed && baseline.tag === 'v0.1.0-beta.4',
  'Missing verified native beta.4 record for this target',
);
assert.ok([3, 4].includes(process.argv.length), 'Usage: pnpm test:upgrade PATH_TO_BETA4_ARCHIVE [CANDIDATE_BINARY]');
const input = path.resolve(process.argv[2]);
const stat = fs.lstatSync(input);
assert.ok(stat.isFile() && stat.size === expected.bytes, 'Unexpected archive type or length');
const hash = (data) => createHash('sha256').update(data).digest('hex');
const bytes = fs.readFileSync(input);
assert.equal(hash(bytes), expected.sha256, 'Archive digest does not match the release record');
const binary = path.join('bin', windows ? 'atlas.exe' : 'atlas');
const current = process.argv[3] ? path.resolve(process.argv[3]) : path.join(root, binary);
assert.ok(fs.lstatSync(current).isFile(), 'Build the candidate CLI first');
const env = Object.fromEntries(
  Object.entries(process.env).filter(
    ([key]) => !/^(GIT_|ATLAS_|NODE_OPTIONS$|TAR_OPTIONS$)/i.test(key),
  ),
);
Object.assign(env, {
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: windows ? 'NUL' : os.devNull,
  GIT_TERMINAL_PROMPT: '0',
  GIT_AUTHOR_NAME: 'Upgrade fixture',
  GIT_AUTHOR_EMAIL: 'upgrade@atlas.invalid',
  GIT_COMMITTER_NAME: 'Upgrade fixture',
  GIT_COMMITTER_EMAIL: 'upgrade@atlas.invalid',
});
const parent = fs.realpathSync(os.tmpdir());
const temp = fs.mkdtempSync(path.join(parent, 'atlas-upgrade-'));
const repo = path.join(temp, 'project');
const old = path.join(temp, 'baseline');
const original = path.join(temp, 'unmodified.sqlite');
const dbPath = path.join(repo, '.git', 'atlas', 'ledger.sqlite');

function run(cmd, args, exit = 0, cwd = repo) {
  const result = spawnSync(cmd, args, {
    cwd,
    env,
    timeout: 90000,
    maxBuffer: 4 << 20,
    windowsHide: true,
    encoding: 'utf8',
  });
  if (result.error) throw result.error;
  assert.equal(
    result.status,
    exit,
    path.basename(cmd) + ' ' + args[0] + ' returned an unexpected status',
  );
  return result.stdout.trim();
}
function database(fn, readOnly = false) {
  const db = new DatabaseSync(dbPath, { readOnly });
  try {
    return fn(db);
  } finally {
    db.close();
  }
}
function snapshot() {
  return database(
    (db) =>
      db
        .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
        .all()
        .map(({ name }) => {
          assert.match(name, /^[A-Za-z0-9_]+$/);
          return [
            name,
            db
              .prepare('SELECT * FROM "' + name + '"')
              .all()
              .map((row) => JSON.stringify(row))
              .sort(),
          ];
        }),
    true,
  );
}

try {
  fs.mkdirSync(repo);
  fs.mkdirSync(old);
  const candidate = process.env.ATLAS_UPGRADE_COMMIT;
  if (candidate !== undefined) {
    assert.match(candidate, /^[a-f0-9]{40}$/);
    assert.equal(run('git', ['rev-parse', 'HEAD'], 0, root), candidate);
    assert.equal(
      run('git', ['status', '--porcelain'], 0, root),
      '',
      'Expected clean candidate source',
    );
  }
  // Extract exactly the checked bytes, independently of subsequent input changes.
  const archive = path.join(temp, expected.name);
  fs.writeFileSync(archive, bytes, { flag: 'wx' });
  // Git Bash puts GNU tar ahead of the Windows ZIP-capable reader.
  const tar = windows ? path.join(process.env.SystemRoot, 'System32', 'tar.exe') : 'tar';
  run(tar, ['-xf', archive, '-C', old]);
  // Install the original release's locked analyzer runtime from cache.
  // Running via pnpm supplies its trusted JS entry point on Windows as well.
  const pnpm = process.env.npm_execpath;
  assert.ok(
    pnpm && path.isAbsolute(pnpm) && /^pnpm\.c?js$/.test(path.basename(pnpm)),
    'Run via pnpm test:upgrade',
  );
  assert.equal(run(process.execPath, [pnpm, '--version'], 0, old), '10.33.2');
  run(
    process.execPath,
    [pnpm, 'install', '--prod', '--offline', '--frozen-lockfile', '--ignore-scripts'],
    0,
    old,
  );
  const previous = path.join(old, binary);
  assert.equal(run(previous, ['version']), 'atlas 0.1.0-beta.4');
  const git = (...args) => run('git', args);
  git('init', '--template=', '-b', 'main');
  function addFile(name) {
    fs.writeFileSync(path.join(repo, name + '.ts'), 'export const ' + name + ' = 1;\n');
    git('add', '--', name + '.ts');
    git('commit', '-m', 'add ' + name);
  }
  addFile('base');
  git('switch', '-c', 'agent/a');
  addFile('left');
  git('switch', '-c', 'agent/b', 'main');
  addFile('right');
  run(previous, ['init']);
  // Never invoke cleanup on beta.4, even with a preview flag.
  const receipt = JSON.parse(run(previous, ['verify', 'agent/a', 'agent/b'], 3));
  assert.equal(receipt.verdict, 'NOT_VERIFIED');
  assert.equal(receipt.report.classification, 'NO_DETECTED_CONFLICT');
  assert.ok(receipt.id && receipt.receipt_hash);
  const events = [
    'integration.landing',
    'integration.landed',
    'integration.reconciled',
    'verification.completed',
    'recovery.requested',
    'recovery.completed',
    'retention.pruned',
  ];
  const schema = database((db) => {
    const add = db.prepare(
      "INSERT INTO events(idempotency_key,type,payload,recorded_at) VALUES(?,?,'{}','2020-01-01T00:00:00Z')",
    );
    for (const type of [...events, 'tool.observed']) add.run('seed-' + type, type);
    db.exec("INSERT INTO facts VALUES('orphan','symbol','unused','{}')");
    assert.equal(db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get().busy, 0);
    return db.prepare('PRAGMA user_version').get().user_version;
  });
  if (fs.existsSync(dbPath + '-wal')) assert.equal(fs.statSync(dbPath + '-wal').size, 0);
  fs.renameSync(dbPath, original);
  const originalHash = hash(fs.readFileSync(original));
  fs.copyFileSync(original, dbPath, fs.constants.COPYFILE_EXCL);
  const before = snapshot();
  const validate = new Ajv({ strict: false }).compile(
    JSON.parse(fs.readFileSync(path.join(root, 'pkg/protocol/config-report.schema.json'), 'utf8')),
  );
  const setup = JSON.parse(run(current, ['config', 'explain'], 2));
  assert.equal(validate(setup), true, JSON.stringify(validate.errors));
  assert.equal(setup.status, 'incomplete');
  assert.deepEqual(snapshot(), before, 'Diagnostic changed the old ledger');
  const refs = git('show-ref');
  const show = (id, exit = 0) => JSON.parse(run(current, ['receipt', 'show', id], exit));
  assert.deepEqual(show(receipt.id), receipt);
  for (const args of [[], ['--dry-run'], ['--older-than', '30']]) {
    const preview = JSON.parse(run(current, ['prune', ...args]));
    assert.equal(preview.applied, false);
    assert.deepEqual(preview.eligible, { events: 1, unreferenced_facts: 1 });
    assert.deepEqual(preview.pruned, { events_deleted: 0, facts_deleted: 0 });
    assert.deepEqual(snapshot(), before, 'Preview changed ledger rows');
  }
  const apply = () => JSON.parse(run(current, ['prune', '--older-than', '30', '--apply']));
  const first = apply();
  assert.equal(first.applied, true);
  assert.deepEqual(first.pruned, { events_deleted: 1, facts_deleted: 1 });
  const after = snapshot();
  assert.deepEqual(apply().pruned, { events_deleted: 0, facts_deleted: 0 });
  assert.deepEqual(snapshot(), after, 'An empty second cleanup must have no side effects');
  assert.deepEqual(show(receipt.id), receipt);
  const ledgerVersion = () => database((db) => db.prepare('PRAGMA user_version').get().user_version, true);
  assert.equal(ledgerVersion(), schema, 'Receipt review and cleanup migrated the ledger');
  const initialized = JSON.parse(run(current, ['init']));
  assert.equal(initialized.initialized, true);
  const candidateSchema = ledgerVersion();
  assert.ok(candidateSchema >= 5, 'Candidate did not migrate the old ledger to schema 5 or newer');
  assert.deepEqual(snapshot(), after, 'Index migration changed ledger rows');
  assert.deepEqual(show(receipt.id), receipt);
  database((db) => {
    const seeded = db
      .prepare("SELECT type FROM events WHERE idempotency_key LIKE 'seed-%' ORDER BY sequence")
      .all();
    assert.deepEqual(
      seeded.map((row) => row.type),
      events,
    );
    assert.equal(
      db
        .prepare(
          "SELECT count(*) AS n FROM events WHERE type='retention.pruned' AND json_extract(payload,'$.events_deleted')=1",
        )
        .get().n,
      1,
    );
    const row = db.prepare('SELECT payload FROM receipts WHERE id=?').get(receipt.id);
    db.prepare('INSERT INTO receipts(id,payload) VALUES(?,?)').run('misindexed', row.payload);
    db.prepare('UPDATE receipts SET payload=? WHERE id=?').run(
      JSON.stringify({ ...receipt, reason: 'changed in fixture' }),
      receipt.id,
    );
  });
  for (const id of [receipt.id, 'misindexed']) {
    assert.equal(show(id, 4).error, 'receipt integrity unavailable');
    run(current, ['land', '--receipt', id, '--target', 'refs/heads/atlas/staging'], 1);
  }
  assert.equal(git('show-ref'), refs);
  assert.equal(hash(fs.readFileSync(original)), originalHash);
  console.log(
    JSON.stringify({
      completed: true,
      baseline: baseline.tag,
      candidate_source: candidate,
      candidate_binary_sha256: hash(fs.readFileSync(current)),
      archive: expected.name,
      sha256: expected.sha256,
      ledger_schema: schema,
      candidate_ledger_schema: candidateSchema,
      stored_receipt: receipt.verdict,
      setup_status: setup.status,
      old_receipt_readable: true,
      previews_unchanged: 3,
      deleted: first.pruned,
      reapplied_deletions: 0,
      protected_seed_events: events.length,
      audit_records_added: 1,
      invalid_lookups_refused: 2,
      landing_attempts_refused: 2,
      unchanged_refs: true,
      original_preserved: true,
    }),
  );
} finally {
  const resolved = fs.realpathSync(temp);
  assert.equal(path.dirname(resolved), parent);
  assert.equal(resolved, temp);
  assert.ok(path.basename(resolved).startsWith('atlas-upgrade-'));
  fs.rmSync(temp, { force: true, recursive: true });
}

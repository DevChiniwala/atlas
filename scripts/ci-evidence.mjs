import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const marker = 'dist/ci-evidence-start.json';
const phases = new Set([
  'native-package',
  'docker-package',
  'publication-local',
  'publication-public',
]);
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
function bytes(file) {
  const stat = fs.lstatSync(file);
  if (!stat.isFile() || stat.size > 64 * 1024 * 1024)
    throw Error('Evidence must be a bounded regular file');
  return fs.readFileSync(file);
}
const head = (root) =>
  execFileSync('git', ['rev-parse', 'HEAD'], {
    cwd: root,
    encoding: 'utf8',
    windowsHide: true,
  }).trim();
export function startEvidence(root, { commit = head(root), now = Date.now() } = {}) {
  if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(commit))
    throw Error('Invalid evidence source commit');
  fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
  fs.writeFileSync(
    path.join(root, marker),
    JSON.stringify({ source_commit: commit, started_at: new Date(now).toISOString() }),
    { flag: 'wx' },
  );
}
export function collectEvidence(
  root,
  phase,
  { commit = head(root), now = Date.now(), platform = process.platform, arch = process.arch } = {},
) {
  if (!phases.has(phase)) throw Error('Unsupported evidence phase');
  const start = JSON.parse(bytes(path.join(root, marker)));
  if (start.source_commit !== commit || !Number.isFinite(Date.parse(start.started_at)))
    throw Error('Evidence source changed');
  const os = { win32: 'windows', linux: 'linux', darwin: 'darwin' }[platform];
  const cpu = { x64: 'amd64', arm64: 'arm64' }[arch];
  if (!os || !cpu) throw Error('Unsupported native evidence platform');
  const packagePhase = phase.endsWith('-package');
  const file = packagePhase ? `package-smoke-${os}-${cpu}.json` : `${phase}.json`;
  const raw = bytes(path.join(root, 'docs/evidence', file));
  const report = JSON.parse(raw);
  const at = Date.parse(report.tested_at);
  if (!Number.isFinite(at) || at < Date.parse(start.started_at) || at > now + 30000)
    throw Error('Historical or invalid evidence timestamp');
  if (packagePhase) {
    if (
      report.source_commit !== commit ||
      report.source_dirty !== false ||
      report.platform !== platform ||
      report.arch !== arch ||
      !/^[a-f0-9]{64}$/.test(report.sha256 || '')
    )
      throw Error('Native package evidence does not match this source/platform');
    if (
      !Array.isArray(report.commands) ||
      !report.commands.length ||
      report.commands.some((c) => c.exit_code !== 0)
    )
      throw Error('Package commands did not complete successfully');
    const expected =
      phase === 'docker-package'
        ? 'Docker candidate FAIL/PASS with individual PASS and stale landing rejection'
        : 'offline static demo conflict/control with NOT_VERIFIED';
    if (
      !Array.isArray(report.checks) ||
      report.checks.length !== 15 ||
      !report.checks.includes(expected)
    )
      throw Error('Package evidence belongs to a different execution phase');
  } else {
    const expected = phase === 'publication-local' ? 'local' : 'public-build-test';
    if (
      report.mode !== expected ||
      report.deployed !== false ||
      !Array.isArray(report.checks) ||
      !report.checks.length
    )
      throw Error('Publication evidence belongs to a different phase');
  }
  const directory = path.join(root, 'docs/evidence/ci-proof');
  fs.mkdirSync(directory, { recursive: true });
  const output = path.join(directory, `${phase}.json`);
  const result = {
    schema_version: '1',
    source_commit: commit,
    phase,
    evidence_started_at: start.started_at,
    recorded_at: new Date(now).toISOString(),
    original_report_sha256: hash(raw),
    report,
  };
  fs.writeFileSync(output, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
  return { phase, source_commit: commit, sha256: hash(fs.readFileSync(output)), path: output };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = path.resolve(import.meta.dirname, '..');
  if (process.argv[2] === 'start') startEvidence(root);
  else console.log(JSON.stringify(collectEvidence(root, process.argv[2])));
}

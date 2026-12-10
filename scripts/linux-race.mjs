import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const args = [
  'run',
  '--rm',
  '--mount',
  `type=bind,src=${root},dst=/src,readonly`,
  '--workdir',
  '/src',
  'golang:1.27.1',
  'go',
  'test',
  '-race',
  '-count=1',
  './...',
];
const started_at = new Date().toISOString();
const result = spawnSync('docker', args, {
  cwd: root,
  encoding: 'utf8',
  timeout: 300000,
  maxBuffer: 8 * 1024 * 1024,
  windowsHide: true,
});
fs.writeFileSync(
  path.join(root, 'docs/evidence/linux-race.json'),
  JSON.stringify(
    {
      started_at,
      command: 'docker',
      args,
      exit_code: result.status,
      stdout: result.stdout,
      stderr: result.stderr,
      error: result.error?.message,
      note: 'Linux container unit/race tests; optional nested Docker integration tests are skipped. Real verifier containers are tested separately on the host.',
    },
    null,
    2,
  ),
);
console.log(result.stdout);
if (result.status !== 0) console.error(result.stderr);
process.exitCode = result.status === 0 ? 0 : 1;

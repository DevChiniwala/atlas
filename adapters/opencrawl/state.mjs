import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { endpointURL } from './client.mjs';

export function loadConfig(repoRoot) {
  try {
    const env = Object.fromEntries(
      Object.entries(process.env).filter(([k]) => !k.toUpperCase().startsWith('GIT_')),
    );
    Object.assign(env, {
      GIT_CONFIG_NOSYSTEM: '1',
      GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : '/dev/null',
      GIT_TERMINAL_PROMPT: '0',
    });
    const common = fs.realpathSync(
      execFileSync(
        'git',
        [
          '-C',
          repoRoot,
          '-c',
          'core.hooksPath=' + (process.platform === 'win32' ? 'NUL' : '/dev/null'),
          'rev-parse',
          '--path-format=absolute',
          '--git-common-dir',
        ],
        {
          env,
          encoding: 'utf8',
          windowsHide: true,
          timeout: 5000,
          stdio: ['ignore', 'pipe', 'ignore'],
        },
      ).trim(),
    );
    let dir = common;
    for (const part of ['atlas', 'connections']) {
      dir = path.join(dir, part);
      const i = fs.lstatSync(dir);
      if (!i.isDirectory() || i.isSymbolicLink()) return null;
    }
    const file = path.join(dir, 'opencrawl.json'),
      info = fs.lstatSync(file);
    if (!info.isFile() || info.isSymbolicLink() || info.size > 65536) return null;
    const c = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (c.version !== 1 || c.status !== 'verified' || !Number.isFinite(Date.parse(c.checked_at)))
      return null;
    return { ...c, endpoint: endpointURL(c.endpoint).toString() };
  } catch {
    return null;
  }
}

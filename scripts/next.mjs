// Project-scoped CLI environment; never changes global Next.js preferences.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { writeWebNotices } from './web-notices.mjs';
const web = path.resolve(import.meta.dirname, '../web'),
  require = createRequire(path.join(web, 'package.json'));
export function runNext(args, { spawnProcess = spawn } = {}) {
  if (!['build', 'dev'].includes(args[0]))
    throw Error('Only project build/dev commands are supported');
  const child = spawnProcess(process.execPath, [require.resolve('next/dist/bin/next'), ...args], {
    cwd: web,
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
    stdio: 'inherit',
    windowsHide: true,
  });
  const stop = (signal) => child.kill(signal),
    interrupt = () => stop('SIGINT'),
    terminate = () => stop('SIGTERM');
  process.on('SIGINT', interrupt);
  process.on('SIGTERM', terminate);
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      process.off('SIGINT', interrupt);
      process.off('SIGTERM', terminate);
    };
    child.once('error', (e) => {
      cleanup();
      reject(e);
    });
    child.once('exit', (code, signal) => {
      cleanup();
      resolve(code ?? (signal ? 130 : 1));
    });
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv[2] === 'build') writeWebNotices(path.resolve(web, '..'));
    process.exitCode = await runNext(process.argv.slice(2));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}

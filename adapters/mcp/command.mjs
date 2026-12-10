import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execute = promisify(execFile);
const error = (text) => ({ isError: true, content: [{ type: 'text', text }] });

export function validBranch(s) {
  return (
    typeof s === 'string' &&
    s.length >= 1 &&
    s.length <= 256 &&
    /^[A-Za-z0-9][A-Za-z0-9_./-]*$/.test(s) &&
    !s.includes('..') &&
    s.split('/').every((part) => part !== '' && part !== '.')
  );
}

export function validBranches(args) {
  return (
    args !== null &&
    typeof args === 'object' &&
    !Array.isArray(args) &&
    Object.keys(args).sort().join(',') === 'left,right' &&
    validBranch(args.left) &&
    validBranch(args.right)
  );
}

export function validId(s) {
  return typeof s === 'string' && s.length >= 1 && s.length <= 128 && /^[A-Za-z0-9_-]+$/.test(s);
}

export function validTitle(s) {
  return typeof s === 'string' && s.length >= 1 && s.length <= 256;
}

export function validStatus(s) {
  return ['open', 'in_progress', 'completed', 'failed'].includes(s);
}

// Repository code is never used as a shell command. Unexpected process output
// stays private; only a parsed object report crosses the MCP response boundary.
export async function atlasCommand(
  binary,
  repo,
  command,
  { timeout = 60000, executor = execute } = {},
) {
  let stdout;
  try {
    ({ stdout } = await executor(binary, ['--repo', repo, ...command], {
      timeout,
      maxBuffer: 8 * 1024 * 1024,
      windowsHide: true,
    }));
  } catch (e) {
    if (![1, 3].includes(e?.code)) return error('ATLAS execution unavailable');
    stdout = e.stdout;
  }
  let report;
  try {
    if (typeof stdout !== 'string') throw Error();
    report = JSON.parse(stdout);
    if (report === null || typeof report !== 'object' || Array.isArray(report)) throw Error();
  } catch {
    return error('ATLAS returned an invalid JSON report');
  }
  return {
    content: [{ type: 'text', text: stdout }],
    structuredContent: report,
  };
}

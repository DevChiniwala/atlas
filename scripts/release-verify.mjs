import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { betaTag } from '../web/release.mjs';
export function verifyReleaseSource(root, tag) {
  if (tag !== betaTag) throw Error('Release tag must match the declared beta version');
  const git = (...args) => {
    const result = spawnSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true });
    if (result.status !== 0) throw Error('Cannot validate release Git preconditions');
    return result.stdout.trim();
  };
  const head = git('rev-parse', 'HEAD');
  if (
    git('rev-parse', `${tag}^{commit}`) !== head ||
    git('rev-parse', 'refs/remotes/origin/master') !== head
  )
    throw Error('Release tag, checkout and current remote master must identify the same commit');
  if (git('status', '--porcelain')) throw Error('Release checkout must be clean');
  return { tag, commit: head };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(verifyReleaseSource(process.cwd(), process.argv[2])));

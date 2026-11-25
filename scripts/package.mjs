import {createWriteStream} from 'node:fs';
import fs from 'node:fs';
import path from 'node:path';
import {execSync} from 'node:child_process';
import {createGzip} from 'node:zlib';
import {pipeline} from 'node:stream/promises';
import {Readable} from 'node:stream';

const root = path.resolve(import.meta.dirname, '..');
const distDir = path.join(root, 'dist');
const pkgDir = path.join(distDir, 'packages');
fs.mkdirSync(pkgDir, {recursive: true});

const runtimeDirs = ['analyzers', 'adapters', 'scripts', 'pkg'];
const runtimeFiles = ['package.json', 'pnpm-lock.yaml', 'THIRD_PARTY_NOTICES.md', 'LICENSE'];

const webOut = path.join(root, 'web', 'out');
const hasWebBuild = fs.existsSync(path.join(webOut, 'index.html'));

const manifest = JSON.parse(fs.readFileSync(path.join(distDir, 'manifest.json'), 'utf8'));
const version = manifest.version || '0.1.0-dev';

function collectFiles(dir, base) {
  const entries = [];
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    const rel = path.posix.join(base, entry.name);
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    if (entry.isDirectory()) {
      entries.push(...collectFiles(full, rel));
    } else if (entry.isFile()) {
      entries.push({abs: full, rel});
    }
  }
  return entries;
}

const results = [];

for (const target of manifest.targets) {
  if (!target.ok) continue;
  const binaryName = target.file;
  const binaryPath = path.join(distDir, binaryName);
  if (!fs.existsSync(binaryPath)) continue;

  const [, goos, goarch] = binaryName.match(/atlas-(\w+)-(\w+)/) || [];
  const archiveName = `atlas-${version}-${goos}-${goarch}`;
  const isWindows = goos === 'windows';
  const ext = process.platform === 'win32' ? '.zip' : (isWindows ? '.zip' : '.tar.gz');
  const archiveFile = archiveName + ext;
  const archivePath = path.join(pkgDir, archiveFile);

  const files = [];

  files.push({abs: binaryPath, rel: `bin/${binaryName.replace(`atlas-${goos}-${goarch}`, 'atlas')}`});

  for (const dir of runtimeDirs) {
    const full = path.join(root, dir);
    if (fs.existsSync(full)) {
      files.push(...collectFiles(full, dir));
    }
  }
  for (const f of runtimeFiles) {
    const full = path.join(root, f);
    if (fs.existsSync(full)) files.push({abs: full, rel: f});
  }
  if (hasWebBuild) {
    files.push(...collectFiles(webOut, 'web/out'));
  }

  console.log(`Packaging ${archiveFile} (${files.length} files)...`);

  const tmpDir = path.join(distDir, `_stage_${archiveName}`);
  fs.mkdirSync(tmpDir, {recursive: true});
  for (const f of files) {
    const dest = path.join(tmpDir, f.rel);
    fs.mkdirSync(path.dirname(dest), {recursive: true});
    fs.copyFileSync(f.abs, dest);
  }
  try {
    if (process.platform === 'win32') {
      execSync(`powershell -NoProfile -Command "Compress-Archive -Path '${tmpDir.replace(/'/g, "''")}\\*' -DestinationPath '${archivePath.replace(/'/g, "''")}' -Force"`, {windowsHide: true, timeout: 120000});
    } else {
      execSync(`tar -czf '${archivePath.replace(/'/g, "'\\''")}' -C '${tmpDir.replace(/'/g, "'\\''")}' .`, {windowsHide: true, timeout: 120000});
    }
    const stat = fs.statSync(archivePath);
    console.log(`  OK (${(stat.size / 1024 / 1024).toFixed(1)} MB)`);
    results.push({archive: archiveFile, target: target.target, ok: true, files: files.length});
  } catch (e) {
    console.error(`  FAILED: ${e.message}`);
    results.push({archive: archiveFile, target: target.target, ok: false, error: e.message});
  } finally {
    fs.rmSync(tmpDir, {recursive: true, force: true});
  }
}

import {createHash} from 'node:crypto';
const checksums = [];
for (const r of results) {
  if (!r.ok) continue;
  const archivePath = path.join(pkgDir, r.archive);
  const hash = createHash('sha256');
  hash.update(fs.readFileSync(archivePath));
  const digest = hash.digest('hex');
  checksums.push(`${digest}  ${r.archive}`);
}
fs.writeFileSync(path.join(pkgDir, 'SHA256SUMS'), checksums.join('\n') + '\n');

const pkgManifest = {packaged_at: new Date().toISOString(), version, packages: results, checksums};
fs.writeFileSync(path.join(pkgDir, 'manifest.json'), JSON.stringify(pkgManifest, null, 2));

const failed = results.some(r => !r.ok);
console.log(failed ? '\nSome packages failed.' : `\n${results.length} packages created with SHA256SUMS.`);
process.exitCode = failed ? 1 : 0;

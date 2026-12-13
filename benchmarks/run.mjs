import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

import { fixtures } from './fixtures.mjs';
import { changedPaths, overlap, receiptSummary, summarize } from './metrics.mjs';

const root = path.resolve(import.meta.dirname, '..');
const binary = path.join(root, 'bin', process.platform === 'win32' ? 'atlas.exe' : 'atlas');

const digest = (b) => createHash('sha256').update(b).digest('hex');

export function sourceContext(directory, env) {
  const run = (args) =>
    spawnSync('git', args, { cwd: directory, env, encoding: 'utf8', windowsHide: true });
  const inside = run(['rev-parse', '--is-inside-work-tree']);
  const prefix = run(['rev-parse', '--show-prefix']);

  if (inside.status !== 0 || inside.stdout.trim() !== 'true' || prefix.status !== 0 || prefix.stdout.trim() !== '') {
    return { source_commit: null, source_dirty: null };
  }

  const head = run(['rev-parse', 'HEAD']);
  if (head.status !== 0) {
    return { source_commit: null, source_dirty: null };
  }

  const status = run(['status', '--porcelain']);
  assert.equal(status.status, 0);
  return { source_commit: head.stdout.trim(), source_dirty: status.stdout.length > 0 };
}

export function options(args) {
  const out = {
    repetitions: 1,
    ids: null,
    output: path.join(root, 'docs/evidence/benchmark-latest.json'),
  };
  const seen = new Set();

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    assert.ok(
      ['--repetitions', '--cases', '--output'].includes(a) && !seen.has(a) && i + 1 < args.length,
      'usage: node benchmarks/run.mjs [--repetitions 1..3] [--cases ID,ID] [--output FILE.json]',
    );
    seen.add(a);
    const v = args[++i];

    if (a === '--repetitions') {
      assert.match(v, /^[1-3]$/);
      out.repetitions = Number(v);
    } else if (a === '--cases') {
      out.ids = v.split(',');
      assert.ok(
        out.ids.length &&
          new Set(out.ids).size === out.ids.length &&
          out.ids.every((id) => fixtures.some((f) => f.id === id)),
        'unknown or duplicate fixture',
      );
    } else {
      assert.ok(v.endsWith('.json'), 'output must be JSON');
      out.output = path.resolve(v);
    }
  }
  return out;
}

// Compiler oracle for generated fixtures, never an execution authorization.
export function oracle(files) {
  const virtual = '/atlas-benchmark-oracle/';
  const opts = {
    strict: true,
    noEmit: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.NodeNext,
    types: [],
  };
  const host = ts.createCompilerHost(opts);
  const read = host.readFile.bind(host);
  const exists = host.fileExists.bind(host);

  const libRoot = path.dirname(ts.getDefaultLibFilePath(opts));
  const trusted = (p) => {
    const rel = path.relative(libRoot, path.resolve(p));
    return rel !== '' && !path.isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + path.sep);
  };
  const inside = (p) => p === virtual.slice(0, -1) || p.startsWith(virtual);

  host.readFile = (p) => (inside(p) ? files[p.slice(virtual.length)] : trusted(p) ? read(p) : undefined);
  host.fileExists = (p) => (inside(p) ? Object.hasOwn(files, p.slice(virtual.length)) : trusted(p) && exists(p));
  host.directoryExists = (p) =>
    inside(p) || path.resolve(p) === libRoot || (trusted(p) && ts.sys.directoryExists(p));
  host.getCurrentDirectory = () => virtual;
  host.getSourceFile = (p, language) => {
    const source = host.readFile(p);
    return source === undefined ? undefined : ts.createSourceFile(p, source, language, true);
  };

  const program = ts.createProgram(
    Object.keys(files)
      .filter((p) => p.endsWith('.ts'))
      .map((p) => virtual + p),
    opts,
    host,
  );

  const diagnostics = ts.getPreEmitDiagnostics(program).map((d) => ({
    code: d.code,
    path: d.file?.fileName.startsWith(virtual) ? d.file.fileName.slice(virtual.length) : null,
    message: ts.flattenDiagnosticMessageText(d.messageText, '\n'),
  }));

  return { exit_code: diagnostics.length ? 1 : 0, diagnostics };
}

export function fixtureEnvironment() {
  const env = { ...process.env };
  for (const k of Object.keys(env)) {
    if (k.startsWith('GIT_') || ['ATLAS_OPENCRAWL_TOKEN', 'ATLAS_TEST_IMAGE'].includes(k)) {
      delete env[k];
    }
  }
  Object.assign(env, {
    ATLAS_ANALYZER: path.join(root, 'analyzers/typescript/worker.mjs'),
    GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : os.devNull,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'ATLAS Fixture',
    GIT_AUTHOR_EMAIL: 'fixture@atlas.invalid',
    GIT_COMMITTER_NAME: 'ATLAS Fixture',
    GIT_COMMITTER_EMAIL: 'fixture@atlas.invalid',
    GIT_AUTHOR_DATE: '2000-01-01T00:00:00Z',
    GIT_COMMITTER_DATE: '2000-01-01T00:00:00Z',
  });
  return env;
}

export function benchmark(args = process.argv.slice(2)) {
  const config = options(args);
  const image = process.env.ATLAS_BENCH_TEST_IMAGE ?? '';
  assert.ok(
    !image || /^sha256:[a-f0-9]{64}$/.test(image),
    'ATLAS_BENCH_TEST_IMAGE must be an approved immutable local image ID',
  );

  const corpus = fixtures.filter((f) => !config.ids || config.ids.includes(f.id));

  const env = fixtureEnvironment();

  const tempRoot = fs.realpathSync(os.tmpdir());
  const rows = [];
  const commands = [];

  function invoke(cmd, args, cwd, { allowed = [0], record = true } = {}) {
    const start = performance.now();
    const r = spawnSync(cmd, args, {
      cwd,
      env,
      encoding: 'utf8',
      windowsHide: true,
      timeout: 180000,
      maxBuffer: 8 * 1024 * 1024,
    });
    const ms = performance.now() - start;
    if (record) {
      commands.push({ command: path.basename(cmd), args, cwd, exit_code: r.status, elapsed_ms: ms });
    }
    assert.ok(
      allowed.includes(r.status),
      `${path.basename(cmd)} ${args.join(' ')} failed: ${r.error?.message ?? r.stderr}\n${r.stdout}`,
    );
    return { stdout: r.stdout, exit_code: r.status, elapsed_ms: ms };
  }

  const provenance = {
    source_commit: null,
    source_dirty: null,
    binary_sha256: digest(fs.readFileSync(binary)),
    analyzer_sources: Object.fromEntries(
      ['worker', 'project', 'solution', 'context'].map((n) => [
        n + '.mjs',
        digest(fs.readFileSync(path.join(root, 'analyzers/typescript', n + '.mjs'))),
      ]),
    ),
    corpus_sha256: digest(JSON.stringify(fixtures)),
    selected_sha256: digest(JSON.stringify(corpus)),
    fixtures: corpus,
  };
  Object.assign(provenance, sourceContext(root, env));

  const report = {
    schema_version: '2',
    fixture_version: '2',
    completed: false,
    executed_at: new Date().toISOString(),
    configuration: {
      repetitions: config.repetitions,
      image: image || null,
      oracle: 'pinned TypeScript Compiler API, strict explicit generated files; no configuration or execution gate',
      execution_consent: image ? 'explicit ATLAS_BENCH_TEST_IMAGE' : 'absent; execution must remain NOT_VERIFIED',
      network: 'no provider/model/registry calls; Docker verification uses local image with network disabled',
    },
    environment: {
      platform: os.platform(),
      arch: os.arch(),
      cpu: os.cpus()[0]?.model ?? 'unknown',
      cpu_count: os.cpus().length,
      memory_bytes: os.totalmem(),
      node: process.version,
      typescript: ts.version,
      git: invoke('git', ['--version'], root, { record: false }).stdout.trim(),
    },
    provenance,
    methodology:
      '24 deterministic designed fixtures; measured Git/path baselines; compiler oracle is static evidence, not a verifier. Latency includes process startup; descriptive uncontrolled observations. No agent productivity or OpenCrawl effect measured.',
    rows,
    commands,
  };

  function save() {
    fs.mkdirSync(path.dirname(config.output), { recursive: true });
    if (fs.existsSync(config.output)) {
      assert.ok(
        fs.lstatSync(config.output).isFile() && !fs.lstatSync(config.output).isSymbolicLink(),
        'output must be a regular file',
      );
    }
    const temp = config.output + '.' + process.pid + '.tmp';
    try {
      fs.writeFileSync(temp, JSON.stringify({ ...report, summary: summarize(rows) }, null, 2) + '\n', { flag: 'wx' });
      fs.renameSync(temp, config.output);
    } finally {
      if (fs.existsSync(temp)) fs.unlinkSync(temp);
    }
  }

  const workspace = fs.mkdtempSync(path.join(tempRoot, 'atlas-bench-v2-'));

  try {
    for (const fixture of corpus) {
      const dir = path.join(workspace, fixture.id);
      fs.mkdirSync(dir);
      const git = (...a) => invoke('git', a, dir).stdout.trim();
      const write = (p, s) => fs.writeFileSync(path.join(dir, p), s);

      git('init', '--object-format=sha1', '-b', 'main');
      git('config', 'core.autocrlf', 'false');
      write('.gitignore', '.atlas/\n');
      for (const [p, s] of Object.entries(fixture.base)) write(p, s);
      git('add', '.');
      git('commit', '-m', 'base');
      const base = git('rev-parse', 'HEAD');

      git('checkout', '-b', 'a');
      for (const [p, s] of Object.entries(fixture.left)) write(p, s);
      git('add', '.');
      git('commit', '-m', 'left');
      const left = git('rev-parse', 'HEAD');

      git('checkout', '-b', 'b', 'main');
      for (const [p, s] of Object.entries(fixture.right)) write(p, s);
      git('add', '.');
      git('commit', '-m', 'right');
      const right = git('rev-parse', 'HEAD');

      const snapshots = {
        base: fixture.base,
        left: { ...fixture.base, ...fixture.left },
        right: { ...fixture.base, ...fixture.right },
      };
      const oracles = Object.fromEntries(
        Object.entries(snapshots).map(([k, f]) => [k, oracle(f)]),
      );
      const samples = [];
      let merged, files, preflight;

      for (let repeat = 0; repeat < config.repetitions; repeat++) {
        merged = invoke('git', ['merge-tree', '--write-tree', 'a', 'b'], dir, { allowed: [0, 1] });
        const diffStart = performance.now();
        const paths = ['a', 'b'].map((ref) =>
          changedPaths(invoke('git', ['diff', '--name-only', '-z', '--no-renames', base, ref], dir).stdout),
        );
        files = { left: paths[0], right: paths[1], overlap: overlap(...paths) };
        const fileMs = performance.now() - diffStart;

        const result = invoke(binary, ['--repo', dir, 'preflight', 'a', 'b'], root, { allowed: [0, 1, 3] });
        preflight = JSON.parse(result.stdout);
        assert.equal(preflight.classification, fixture.expected.classification, fixture.id);
        assert.equal(merged.exit_code === 0, fixture.expected.git_clean, fixture.id);
        assert.deepEqual(files.overlap, fixture.expected.overlap, fixture.id);

        samples.push({
          repeat,
          git_only: merged.elapsed_ms,
          file_overlap: fileMs,
          atlas_static: result.elapsed_ms,
          preflight_exit_code: result.exit_code,
        });
      }

      const candidate = merged.exit_code === 0 ? merged.stdout.split(/\r?\n/)[0] : null;
      if (candidate) {
        assert.equal(candidate, preflight.candidate_tree_oid);
        const tracked = changedPaths(
          invoke('git', ['ls-tree', '--name-only', '-z', candidate], dir).stdout,
        );
        const sources = Object.fromEntries(
          tracked
            .filter((p) => p.endsWith('.ts'))
            .map((p) => [p, invoke('git', ['show', candidate + ':' + p], dir).stdout]),
        );
        oracles.candidate = oracle(sources);
      } else {
        oracles.candidate = null;
      }

      assert.deepEqual(
        Object.fromEntries(Object.entries(oracles).map(([k, v]) => [k, v?.exit_code ?? null])),
        fixture.expected.oracle,
        fixture.id,
      );
      assert.deepEqual(preflight.input_shas, [left, right]);
      assert.equal(preflight.base_sha, base);

      invoke(binary, ['--repo', dir, 'init'], root);
      let argv;
      if (image) {
        argv = [
          '/usr/local/bin/node',
          '/opt/atlas/node_modules/typescript/bin/tsc',
          '--strict',
          '--noEmit',
          '--ignoreConfig',
          '--target',
          'es2022',
          '--module',
          'nodenext',
          ...Object.keys(snapshots.left)
            .concat(Object.keys(snapshots.right))
            .filter((p, i, a) => p.endsWith('.ts') && a.indexOf(p) === i)
            .sort(),
        ];
        write(
          '.atlas/config.json',
          JSON.stringify({
            version: 1,
            image,
            checks: [{ name: 'typecheck', argv, timeout_seconds: 60 }],
          }),
        );
        invoke(binary, ['--repo', dir, 'config', 'approve', '--accept-execution'], root);
      }

      const result = invoke(binary, ['--repo', dir, 'verify', 'a', 'b'], root, { allowed: [0, 1, 3] });
      const receipt = JSON.parse(result.stdout);
      const summary = receiptSummary(receipt, {
        tree: preflight.candidate_tree_oid,
        heads: [left, right],
        image,
        argv,
      });

      const expected = image
        ? fixture.expected.gate
        : fixture.label === 'textual_conflict'
          ? 'FAIL'
          : 'NOT_VERIFIED';

      const row = {
        id: fixture.id,
        label: fixture.label,
        fixture_sha256: digest(JSON.stringify(fixture)),
        base_sha: base,
        input_shas: [left, right],
        candidate_tree_oid: candidate,
        git: { clean: merged.exit_code === 0, exit_code: merged.exit_code, tree: candidate },
        files,
        oracle: oracles,
        static: {
          classification: preflight.classification,
          gate: preflight.gate,
          analyzer_version: preflight.evidence?.analyzer_version ?? null,
          limitations: preflight.evidence?.limitations ?? [],
        },
        samples,
        verification: { elapsed_ms: result.elapsed_ms, exit_code: result.exit_code, summary, receipt },
        expected_gate: expected,
        expectations_met: summary.verdict === expected,
      };
      rows.push(row);
      if (!row.expectations_met) {
        // Full synthetic receipts remain in the artifact, including abstentions.
        console.error(JSON.stringify({
          fixture: fixture.id,
          expected_gate: expected,
          actual_gate: summary.verdict,
          reason: summary.reason,
          checks: summary.checks,
        }));
      }

      assert.equal(git('rev-parse', 'HEAD'), right, 'active fixture HEAD changed');
      assert.equal(
        invoke('git', ['status', '--porcelain', '-z', '--untracked-files=all'], dir).stdout,
        '',
        'fixture checkout mutated',
      );
      save();
      console.error(`${rows.length}/${corpus.length} ${fixture.id}: ${preflight.classification} / ${summary.verdict}`);
    }

    report.completed = true;
    report.expectations_met = rows.every((r) => r.expectations_met);
    save();
    assert.ok(report.expectations_met, 'verification expectations failed; inspect retained NOT_VERIFIED/FAIL evidence');
    return { output: config.output, summary: summarize(rows), completed: true };
  } catch (e) {
    report.error = String(e.message).slice(0, 1200);
    save();
    throw e;
  } finally {
    const resolved = fs.realpathSync(workspace);
    assert.equal(path.dirname(resolved), tempRoot);
    assert.ok(path.basename(resolved).startsWith('atlas-bench-v2-'));
    assert.ok(!fs.lstatSync(workspace).isSymbolicLink());
    fs.rmSync(workspace, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log(JSON.stringify(benchmark()));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}

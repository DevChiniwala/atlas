import assert from 'node:assert/strict';
export function changedPaths(raw) {
  assert.equal(typeof raw, 'string');
  assert.ok(raw === '' || raw.endsWith('\0'), 'Git path list must be NUL-terminated');
  return raw.split('\0').filter(Boolean).sort();
}
export function overlap(left, right) {
  const other = new Set(right);
  return [...new Set(left)].filter((p) => other.has(p)).sort();
}
export function quantile(values, p) {
  assert.ok(p > 0 && p <= 1);
  if (!values.length) return null;
  assert.ok(values.every((v) => Number.isFinite(v) && v >= 0));
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil(sorted.length * p) - 1];
}
export function confusion(rows, predict, { contractOnly = false } = {}) {
  const eligible = rows.filter(
    (r) =>
      r.label === 'compatible' ||
      r.label === 'contract_conflict' ||
      (!contractOnly && r.label === 'textual_conflict'),
  );
  const out = {
    eligible: eligible.length,
    excluded: rows.length - eligible.length,
    tp: 0,
    fp: 0,
    tn: 0,
    fn: 0,
    unknown_positive: 0,
    unknown_negative: 0,
  };
  for (const r of eligible) {
    const truth = r.label !== 'compatible',
      prediction = predict(r);
    assert.ok(prediction === null || typeof prediction === 'boolean');
    out[
      prediction === null
        ? truth
          ? 'unknown_positive'
          : 'unknown_negative'
        : prediction
          ? truth
            ? 'tp'
            : 'fp'
          : truth
            ? 'fn'
            : 'tn'
    ]++;
  }
  const positives = out.tp + out.fn + out.unknown_positive;
  return {
    ...out,
    precision: out.tp + out.fp ? out.tp / (out.tp + out.fp) : null,
    recall: positives ? out.tp / positives : null,
    coverage: out.eligible ? (out.tp + out.fp + out.tn + out.fn) / out.eligible : null,
  };
}
export function receiptSummary(receipt, { tree, heads, image, argv }) {
  assert.ok(['PASS', 'FAIL', 'NOT_VERIFIED'].includes(receipt.verdict));
  assert.equal(receipt.report.candidate_tree_oid, tree);
  assert.deepEqual(receipt.report.input_shas, heads);
  assert.ok(Array.isArray(receipt.checks));
  for (const c of receipt.checks) {
    assert.ok(['PASS', 'FAIL', 'NOT_VERIFIED'].includes(c.status));
    assert.ok(Number.isInteger(c.exit_code));
  }
  if (image) {
    assert.equal(receipt.executor_image_digest, image);
    assert.equal(receipt.checks.length, 1);
    assert.deepEqual(receipt.checks[0].argv, argv);
  }
  if (receipt.verdict === 'PASS') {
    assert.ok(image, 'PASS needs an explicit verifier image');
    assert.equal(receipt.executor_image_digest, image);
    assert.equal(receipt.report.classification, 'NO_DETECTED_CONFLICT');
    assert.equal(receipt.checks.length, 1);
    assert.equal(receipt.checks[0].name, 'typecheck');
    assert.equal(receipt.checks[0].status, 'PASS');
    assert.equal(receipt.checks[0].exit_code, 0);
    assert.match(receipt.input_manifest_hash, /^[a-f0-9]{64}$/);
    assert.match(receipt.policy_hash, /^[a-f0-9]{64}$/);
    assert.match(receipt.receipt_hash, /^[a-f0-9]{64}$/);
  }
  return {
    verdict: receipt.verdict,
    receipt_id: receipt.id,
    receipt_hash: receipt.receipt_hash,
    policy_hash: receipt.policy_hash,
    executor_image_digest: receipt.executor_image_digest,
    input_manifest_hash: receipt.input_manifest_hash ?? null,
    checks: receipt.checks.map((c) => ({
      name: c.name,
      status: c.status,
      exit_code: c.exit_code,
      duration_ms: c.duration_ms,
    })),
    reason: receipt.reason,
  };
}
export function summarize(rows) {
  const predictions = {
    git_only: (r) => !r.git.clean,
    file_overlap: (r) => r.files.overlap.length > 0,
    atlas_static: (r) =>
      r.static.classification === 'UNKNOWN'
        ? null
        : r.static.classification !== 'NO_DETECTED_CONFLICT',
    atlas_verified: (r) =>
      r.verification.summary.verdict === 'NOT_VERIFIED'
        ? null
        : r.verification.summary.verdict === 'FAIL',
  };
  const strategies = Object.fromEntries(
    Object.entries(predictions).map(([name, predict]) => [
      name,
      {
        all_labeled: confusion(rows, predict),
        contract_only: confusion(rows, predict, { contractOnly: true }),
      },
    ]),
  );
  const statuses = { PASS: 0, FAIL: 0, NOT_VERIFIED: 0 },
    checks = { PASS: 0, FAIL: 0, NOT_VERIFIED: 0 };
  for (const r of rows) {
    statuses[r.verification.summary.verdict]++;
    for (const c of r.verification.summary.checks) checks[c.status]++;
  }
  const latency = Object.fromEntries(
    ['git_only', 'file_overlap', 'atlas_static', 'atlas_verified'].map((mode) => {
      const times = rows.flatMap((r) =>
        mode === 'atlas_verified' ? [r.verification.elapsed_ms] : r.samples.map((s) => s[mode]),
      );
      return [
        mode,
        { observations: times.length, p50_ms: quantile(times, 0.5), p95_ms: quantile(times, 0.95) },
      ];
    }),
  );
  return {
    fixtures: rows.length,
    strategies,
    verification_statuses: statuses,
    required_check_statuses: checks,
    static_unknown: rows.filter((r) => r.static.classification === 'UNKNOWN').length,
    latency,
    atlas_opencrawl: { status: 'NOT_RUN', reason: 'No live provider or context-effect experiment' },
    real_agent_productivity: { status: 'NOT_MEASURED' },
    verification_duration_ms: rows.reduce((n, r) => n + r.verification.elapsed_ms, 0),
  };
}

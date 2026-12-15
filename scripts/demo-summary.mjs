import assert from 'node:assert/strict';

// Only formats the built-in fixture. Source text, logs, argv, filesystem
// roots and arbitrary diagnostic messages never belong in the short view.
function outcome(receipt) {
  const { verdict, checks } = receipt;
  assert.ok(['PASS', 'FAIL', 'NOT_VERIFIED'].includes(verdict));
  if (verdict === 'PASS') {
    assert.ok(
      checks?.length && checks.every((c) => c.status === 'PASS' && c.exit_code === 0),
      'A passing demo receipt must contain completed checks',
    );
  }
  return verdict;
}
function sourceLocation(entry) {
  if (
    !entry ||
    typeof entry.path !== 'string' ||
    !/^[a-zA-Z0-9_@./-]+$/.test(entry.path) ||
    entry.path.startsWith('/') ||
    entry.path.split('/').includes('..') ||
    !Number.isSafeInteger(entry.line)
  )
    return 'fixture';
  return entry.path + ':' + entry.line;
}

export function demoSummary({ evidence, scope_drop }) {
  assert.equal(evidence.length, 2);
  const lines = ['ATLAS demo   Two temporary Git repositories'];
  for (const [index, row] of evidence.entries()) {
    const {
      classification,
      individual_diagnostics: d,
      individual_receipts: individual,
      receipt,
      tree,
    } = row;
    const report = receipt.report;
    assert.equal(classification, index === 0 ? 'CONTRACT_BREAK' : 'NO_DETECTED_CONFLICT');
    assert.equal(report.classification, classification);
    assert.match(tree, /^[a-f0-9]{40}([a-f0-9]{24})?$/);
    assert.equal(tree, report.candidate_tree_oid);
    assert.ok(Number.isSafeInteger(d.left) && Number.isSafeInteger(d.right));
    const verdict = outcome(receipt);
    assert.ok(individual.length === 0 || individual.length === 2);
    if (individual.length === 0) assert.equal(verdict, 'NOT_VERIFIED');
    else assert.deepEqual(individual.map(outcome), ['PASS', 'PASS']);
    lines.push(
      '',
      (index === 0 ? 'Breaking change' : 'Compatible control') + '   ' + classification,
      '  Git merged cleanly   tree ' + tree.slice(0, 12),
      '  TypeScript diagnostics   agent/a ' + d.left + '   agent/b ' + d.right,
    );
    const change = report.evidence.changes.find(
      (c) => c.name === 'AuthResponse' && c.side === 'left',
    );
    const fields = change?.after?.properties?.map((p) => p.name) || [];
    if (
      fields.includes('subjectId') &&
      change?.before?.properties?.some((p) => p.name === 'userId')
    ) {
      lines.push(
        '  ' +
          sourceLocation(change) +
          '   AuthResponse ' +
          (fields.includes('userId')
            ? 'keeps userId and adds subjectId'
            : 'replaces userId with subjectId'),
      );
    }
    const diagnostic = report.evidence.introduced?.find(
      (item) => item.code === 2339 && item.message.includes('userId'),
    );
    if (diagnostic)
      lines.push('  ' + sourceLocation(diagnostic) + '   TS2339  The caller still reads userId.');
    const branches = individual.length ? 'agent/a PASS   agent/b PASS' : 'no individual checks ran';
    lines.push('  Checks   ' + branches + '   combined ' + verdict);
    if (verdict === 'PASS')
      lines.push('  Verified in the temporary project. Your branches are unchanged.');
    else lines.push('  Landing blocked.');
  }
  if (scope_drop) {
    assert.equal(scope_drop.classification, 'UNKNOWN');
    assert.equal(outcome(scope_drop.receipt), 'NOT_VERIFIED');
    lines.push('', 'Narrowed analysis scope   UNKNOWN   NOT_VERIFIED');
  }
  lines.push('', 'Keep userId until callers migrate, or update both branches together.');
  if (evidence.some((row) => row.receipt.verdict === 'NOT_VERIFIED')) {
    lines.push('No container checks ran. Set up the local verifier to test the combined code.');
  }
  return lines.join('\n');
}

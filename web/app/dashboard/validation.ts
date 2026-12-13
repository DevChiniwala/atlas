import { gitID } from './branches';
import type { Receipt } from './types';

export type VerificationJob = {
  id: string;
  state: string;
  receipt?: Receipt;
  error?: string;
};

export function receiptValid(value: unknown): value is Receipt {
  if (!value || typeof value !== 'object') return false;
  const r = value as Receipt;
  return (
    typeof r.id === 'string' &&
    r.id.length > 0 &&
    ['PASS', 'FAIL', 'NOT_VERIFIED'].includes(r.verdict) &&
    typeof r.reason === 'string' &&
    typeof r.report?.candidate_tree_oid === 'string' &&
    typeof r.report?.classification === 'string' &&
    (r.report.input_shas === undefined ||
      (Array.isArray(r.report.input_shas) &&
        r.report.input_shas.length === 2 &&
        r.report.input_shas.every(gitID))) &&
    (r.report.refs === undefined ||
      (Array.isArray(r.report.refs) &&
        r.report.refs.length === 2 &&
        r.report.refs.every((v) => typeof v === 'string'))) &&
    (r.target_ref === undefined || typeof r.target_ref === 'string') &&
    (r.policy_hash === undefined || typeof r.policy_hash === 'string') &&
    Array.isArray(r.checks) &&
    r.checks.every(
      (c) =>
        c &&
        typeof c.name === 'string' &&
        ['PASS', 'FAIL', 'NOT_VERIFIED'].includes(c.status) &&
        (c.duration_ms === undefined || Number.isSafeInteger(c.duration_ms)) &&
        (c.exit_code === undefined || Number.isSafeInteger(c.exit_code)) &&
        (c.truncated === undefined || typeof c.truncated === 'boolean') &&
        typeof c.log === 'string',
    ) &&
    (r.verdict !== 'PASS' ||
      (r.report.classification === 'NO_DETECTED_CONFLICT' &&
        gitID(r.report.candidate_tree_oid) &&
        r.report.input_shas?.length === 2 &&
        r.checks.length > 0 &&
        new Set(r.checks.map((c) => c.name)).size === r.checks.length &&
        r.checks.every((c) => c.name.length > 0 && c.status === 'PASS' && c.exit_code === 0)))
  );
}

export function jobValid(value: unknown): value is VerificationJob {
  if (!value || typeof value !== 'object') return false;
  const job = value as VerificationJob;
  return (
    typeof job.id === 'string' &&
    /^[A-Za-z0-9_-]{1,128}$/.test(job.id) &&
    ['running', 'completed', 'failed', 'cancelled'].includes(job.state) &&
    (job.error === undefined || typeof job.error === 'string') &&
    (job.receipt === undefined ||
      (job.state === 'completed' && !job.error && receiptValid(job.receipt)))
  );
}

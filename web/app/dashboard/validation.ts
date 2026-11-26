import type { Receipt } from "./types";

export type VerificationJob = {
  id: string;
  state: string;
  receipt?: Receipt;
  error?: string;
};

export function receiptValid(value: unknown): value is Receipt {
  if (!value || typeof value !== "object") return false;
  const r = value as Receipt;
  return (
    typeof r.id === "string" &&
    ["PASS", "FAIL", "NOT_VERIFIED"].includes(r.verdict) &&
    typeof r.reason === "string" &&
    typeof r.report?.candidate_tree_oid === "string" &&
    typeof r.report?.classification === "string" &&
    Array.isArray(r.checks) &&
    r.checks.every(
      (c) =>
        c &&
        typeof c.name === "string" &&
        typeof c.status === "string" &&
        typeof c.log === "string",
    ) &&
    (r.verdict !== "PASS" ||
      (r.checks.length > 0 && r.checks.every((c) => c.status === "PASS")))
  );
}

export function jobValid(value: unknown): value is VerificationJob {
  if (!value || typeof value !== "object") return false;
  const job = value as VerificationJob;
  return (
    typeof job.id === "string" &&
    /^[A-Za-z0-9_-]{1,128}$/.test(job.id) &&
    ["running", "completed", "failed", "cancelled"].includes(job.state) &&
    (job.error === undefined || typeof job.error === "string") &&
    (job.receipt === undefined || receiptValid(job.receipt))
  );
}

export type Branch = { ref: string; sha: string };
export type BranchChoice = {
  left: string;
  right: string;
  review?: { heads: [string, string]; tree: string; classification: string };
};

// Match the Go API's branch alphabet. Git remains authoritative for ref validity.
export const supportedRef = (value: string) =>
  /^[A-Za-z0-9][A-Za-z0-9_./-]{0,255}$/.test(value) && !value.endsWith('/');
const shortRef = (ref: string) => ref.replace(/^refs\/heads\//, '');
export const gitID = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9]{40}([a-f0-9]{24})?$/.test(value);

export function branchProblem({ left, right }: BranchChoice) {
  if (!left || !right) return 'Enter both branch names or inspect a pair in Conflicts.';
  if (!supportedRef(left) || !supportedRef(right))
    return 'Use local branch names without spaces. The CLI supports additional Git names.';
  if (shortRef(left) === shortRef(right)) return 'Choose two different local branches.';
  return '';
}

export async function loadBranches(token: string, signal?: AbortSignal) {
  const timeout = AbortSignal.timeout(10000);
  const response = await fetch('/api/v1/branches', {
    headers: { Authorization: `Bearer ${token}` },
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    cache: 'no-store',
  });
  if (!response.ok) throw Error(`Branches returned ${response.status}`);
  const data = await response.json();
  if (
    !Array.isArray(data?.branches) ||
    data.branches.length > 500 ||
    !data.branches.every(
      (b: Branch) =>
        b && typeof b.ref === 'string' && b.ref.startsWith('refs/heads/') && gitID(b.sha),
    ) ||
    new Set(data.branches.map((b: Branch) => b.ref)).size !== data.branches.length
  ) {
    throw Error('Invalid branch response');
  }
  return { branches: data.branches as Branch[], truncated: data.truncated === true };
}

export function matchesReview(branches: Branch[], draft: BranchChoice) {
  const { left, right, review } = draft;
  return (
    !!review &&
    branches.some((b) => b.ref === left && b.sha === review.heads[0]) &&
    branches.some((b) => b.ref === right && b.sha === review.heads[1])
  );
}

export function reviewFor(value: unknown, left: string, right: string): BranchChoice {
  const report = value as Record<string, unknown> | null;
  const heads = report?.input_shas,
    refs = report?.refs,
    classification = report?.classification;
  if (
    !Array.isArray(heads) ||
    heads.length !== 2 ||
    !heads.every(gitID) ||
    !Array.isArray(refs) ||
    refs.length !== 2 ||
    refs[0] !== left ||
    refs[1] !== right ||
    !gitID(report?.base_sha) ||
    !gitID(report?.candidate_tree_oid) ||
    typeof classification !== 'string' ||
    !['TEXTUAL_CONFLICT', 'CONTRACT_BREAK', 'NO_DETECTED_CONFLICT', 'UNKNOWN'].includes(
      classification,
    ) ||
    report?.gate !==
      (['CONTRACT_BREAK', 'TEXTUAL_CONFLICT'].includes(classification) ? 'FAIL' : 'NOT_VERIFIED')
  ) {
    throw Error('Invalid preflight report');
  }
  return {
    left,
    right,
    review: { heads: [heads[0], heads[1]], tree: report.candidate_tree_oid, classification },
  };
}

'use client';
import { useEffect, useState } from 'react';
type Policy = {
  status: string;
  approved: boolean;
  policy_hash?: string;
  image?: string;
  checks?: { index: number; timeout_seconds: number; argument_count: number }[];
};
export async function loadPolicy(token: string, signal: AbortSignal): Promise<Policy> {
  const r = await fetch('/api/v1/policy', {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
    cache: 'no-store',
  });
  if (!r.ok) throw Error(`Policy returned ${r.status}`);
  const p = await r.json();
  if (
    !['valid', 'invalid', 'missing'].includes(p?.status) ||
    typeof p.approved !== 'boolean' ||
    (p.status !== 'valid' && p.approved) ||
    (p.status === 'valid' &&
      (typeof p.policy_hash !== 'string' ||
        !/^[a-f0-9]{64}$/.test(p.policy_hash) ||
        typeof p.image !== 'string' ||
        !/^sha256:[a-f0-9]{64}$/.test(p.image) ||
        !Array.isArray(p.checks) ||
        p.checks.length < 1 ||
        p.checks.length > 16 ||
        !p.checks.every(
          (c: { index: number; timeout_seconds: number; argument_count: number }, i: number) =>
            c &&
            c.index === i &&
            Number.isInteger(c.timeout_seconds) &&
            c.timeout_seconds >= 1 &&
            c.timeout_seconds <= 600 &&
            Number.isInteger(c.argument_count) &&
            c.argument_count >= 1 &&
            c.argument_count <= 128,
        )))
  ) {
    throw Error('Invalid policy response');
  }
  return p.status === 'valid' ? p : { status: p.status, approved: false };
}

export function usePolicy(token: string, active = true) {
  const [generation, setGeneration] = useState(0);
  const [policy, setPolicy] = useState<Policy>(),
    [error, setError] = useState('');
  useEffect(() => {
    setPolicy(undefined);
    setError('');
    if (!active) return;
    const c = new AbortController();
    loadPolicy(token, c.signal)
      .then((p) => {
        if (!c.signal.aborted) setPolicy(p);
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      });
    return () => c.abort();
  }, [token, active, generation]);
  return { policy, error, reload: () => setGeneration((n) => n + 1) };
}

export function PolicyHelp() {
  return (
    <p className="wrap">
      In your repository, run <code>atlas config explain --text</code> to check the image, approval
      and time limits. This reads setup without starting a job.{' '}
      <a href="/docs/cli/#verification-setup">Setup guide</a>
    </p>
  );
}

export default function PolicyView({ token }: { token: string }) {
  const { policy, error, reload } = usePolicy(token);
  return (
    <section className="panel">
      <h2>Current verification policy</h2>
      {error ? (
        <p role="alert">
          {error}{' '}
          <button type="button" className="theme" onClick={reload}>
            Retry policy
          </button>
        </p>
      ) : !policy ? (
        <p role="status">Loading policy…</p>
      ) : (
        <>
          <p>
            Status: {policy.status}. Local approval: {policy.approved ? 'approved' : 'not approved'}
            .
          </p>
          {policy.policy_hash && (
            <p className="wrap">
              Policy hash: <code>{policy.policy_hash}</code>
            </p>
          )}
          {policy.image && (
            <p className="wrap">
              Image: <code>{policy.image}</code>
            </p>
          )}
          {policy.checks?.map((c) => (
            <p key={c.index}>
              Check {c.index + 1}: {c.timeout_seconds}s limit, {c.argument_count} arguments.
            </p>
          ))}
          <p>
            Review names and arguments in <code>.atlas/config.json</code> before approval. They are
            hidden here because they can contain credentials.
          </p>
          <PolicyHelp />
        </>
      )}
    </section>
  );
}

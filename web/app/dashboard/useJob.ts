'use client';
import { useEffect, useState } from 'react';
import { jobValid, type VerificationJob } from './validation';

// Persist only the opaque running ID. Restoring it must never submit a POST.
export function useJob(token: string, repository: string) {
  const [job, setJob] = useState<VerificationJob>(),
    [pollError, setPollError] = useState('');
  const storageKey = `atlas-job:${repository}`;
  const running = job?.state === 'running';
  useEffect(() => {
    try {
      const id = sessionStorage.getItem(storageKey);
      if (id && /^[A-Za-z0-9_-]{1,128}$/.test(id)) setJob({ id, state: 'running' });
    } catch {}
  }, [storageKey]);
  useEffect(() => {
    if (!job) return;
    try {
      if (job.state === 'running') sessionStorage.setItem(storageKey, job.id);
      else sessionStorage.removeItem(storageKey);
    } catch {}
  }, [job, storageKey]);
  useEffect(() => {
    if (!running || !job) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      let delay = 1500;
      try {
        const response = await fetch(`/api/v1/jobs/${encodeURIComponent(job.id)}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
        });
        if (controller.signal.aborted) return;
        if (response.status === 404) {
          setJob({ id: job.id, state: 'unavailable' });
          throw Error(
            'Job no longer exists. The server may have restarted. Check receipts before submitting again',
          );
        }
        if (response.status === 429) {
          const seconds = Number(response.headers.get('Retry-After'));
          delay =
            Number.isFinite(seconds) && seconds > 0
              ? Math.max(1500, Math.min(60, seconds) * 1000)
              : 60000;
        }
        if (!response.ok) throw Error(`Job status returned ${response.status}`);
        const next = await response.json();
        if (!jobValid(next) || next.id !== job.id) throw Error('Invalid job response');
        if (controller.signal.aborted) return;
        setJob(next);
        setPollError('');
      } catch (e) {
        if (!controller.signal.aborted)
          setPollError(e instanceof Error ? e.message : 'Job status unavailable');
      }
      if (!controller.signal.aborted) timer = setTimeout(poll, delay);
    };
    timer = setTimeout(poll, 1500);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [running, job?.id, token]);

  return { job, setJob, pollError, setPollError, running };
}

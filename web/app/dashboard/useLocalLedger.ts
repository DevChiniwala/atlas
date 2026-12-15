'use client';
import { useEffect, useRef, useState } from 'react';
import type { GraphView, State } from './types';
import { receiptValid } from './validation';
import { fixture, fixtureGraph } from './fixtures';
function useProjection<T>(
  path: string,
  token: string,
  initial: T,
  interval: number,
  valid: (value: unknown) => boolean,
) {
  const retryAfter = useRef(0);
  const [revision, setRevision] = useState(0);
  const [refreshed, setRefreshed] = useState('');
  const [data, setData] = useState(initial),
    [ready, setReady] = useState(false),
    [error, setError] = useState('');
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let pending = false;
    let due = retryAfter.current;
    // A tab coming back into view should catch up once. Do not start a second
    // request or bypass a server cooldown on repeated focus/refresh.
    const schedule = () => {
      clearTimeout(timer);
      if (controller.signal.aborted || pending || document.hidden) return;
      timer = setTimeout(refresh, Math.max(0, due - Date.now()));
    };
    const refresh = async () => {
      if (controller.signal.aborted || pending || document.hidden) return;
      pending = true;
      let delay = interval;
      try {
        const response = await fetch(path, {
          headers: { Authorization: `Bearer ${token}` },
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
        });
        if (response.status === 429) {
          const seconds = Number(response.headers.get('Retry-After'));
          delay =
            Number.isFinite(seconds) && seconds > 0
              ? Math.max(interval, Math.min(60, seconds) * 1000)
              : 60000;
          retryAfter.current = Date.now() + delay;
          throw Error(`Local API returned 429. Retrying automatically in ${delay / 1000}s.`);
        }
        if (!response.ok) throw Error(`Local API returned ${response.status}`);
        const value = await response.json();
        if (!valid(value)) throw Error('Local API returned an invalid projection');
        if (!controller.signal.aborted) {
          setData(value);
          setReady(true);
          setRefreshed(new Date().toISOString());
          setError('');
        }
      } catch (e) {
        if (!controller.signal.aborted)
          setError(e instanceof Error ? e.message : 'Local API unavailable');
      }
      pending = false;
      due = Date.now() + delay;
      schedule();
    };
    document.addEventListener('visibilitychange', schedule);
    schedule();
    return () => {
      document.removeEventListener('visibilitychange', schedule);
      controller.abort();
      clearTimeout(timer);
    };
  }, [path, token, interval, valid, revision]);
  return {
    data: token ? data : initial,
    ready,
    error: token ? error : '',
    refreshed,
    retry: () => setRevision((n) => n + 1),
  };
}
const stateValid = (value: unknown): boolean => {
  const s = value as State;
  return (
    !!s &&
    s.mode === 'live' &&
    typeof s.repository?.root === 'string' &&
    Array.isArray(s.tasks) &&
    s.tasks.every(
      (t) =>
        t &&
        typeof t.id === 'string' &&
        typeof t.title === 'string' &&
        typeof t.status === 'string',
    ) &&
    Array.isArray(s.claims) &&
    s.claims.every(
      (c) =>
        c &&
        typeof c.scope === 'string' &&
        typeof c.agent === 'string' &&
        typeof c.state === 'string' &&
        Number.isSafeInteger(c.epoch) &&
        Number.isSafeInteger(c.expires_ms) &&
        Math.abs(c.expires_ms) <= 8.64e15,
    ) &&
    Array.isArray(s.events) &&
    s.events.every(
      (e) =>
        e &&
        typeof e.sequence === 'number' &&
        typeof e.type === 'string' &&
        typeof e.recorded_at === 'string',
    ) &&
    Array.isArray(s.receipts) &&
    s.receipts.every(receiptValid)
  );
};
const graphFields: Record<string, string[]> = {
  sessions: ['id', 'agent', 'branch_ref', 'status', 'started_at'],
  changesets: ['id', 'session_id', 'base_sha', 'head_sha', 'candidate_sha', 'created_at'],
  symbols: ['id', 'changeset_id', 'snapshot', 'path', 'qualified_name', 'kind', 'signature_hash'],
  edges: ['id', 'from_symbol_id', 'to_symbol_id', 'edge_kind', 'confidence'],
  decisions: ['id', 'receipt_id', 'contract_path', 'contract_name', 'assessment', 'reason'],
  stale_decisions: [
    'decision_id',
    'contract_path',
    'contract_name',
    'old_signature_hash',
    'assessment',
  ],
};
const graphValid = (value: unknown): boolean => {
  if (!value || typeof value !== 'object') return false;
  return Object.entries(graphFields).every(([key, fields]) => {
    const rows = (value as Record<string, unknown>)[key];
    return (
      rows === null ||
      (Array.isArray(rows) &&
        rows.every(
          (row) =>
            row &&
            typeof row === 'object' &&
            (key !== 'sessions' ||
              row.ended_at === undefined ||
              typeof row.ended_at === 'string') &&
            (key !== 'changesets' ||
              row.receipt_id === undefined ||
              typeof row.receipt_id === 'string') &&
            (key !== 'symbols' ||
              row.commit_sha === undefined ||
              typeof row.commit_sha === 'string') &&
            fields.every((field) => typeof row[field] === 'string'),
        ))
    );
  });
};
export function sampleReceipt(id: string | null) {
  return id === 'fixture-incompatible' || id === 'fixture-compatible';
}

export function useConnection() {
  const [connection, setConnection] = useState({
    revision: 0,
    token: '',
    initialized: false,
    canResume: false,
    localConnectionAllowed: false,
  });
  useEffect(() => {
    const allowed =
      ['http:', 'https:'].includes(location.protocol) &&
      ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);

    function connect() {
      const search = new URLSearchParams(location.search);
      const sample = search.get('sample') === '1' || sampleReceipt(search.get('receipt'));
      const params = new URLSearchParams(location.hash.slice(1));
      const fragment = params.get('token');
      // Scrub even an empty token in the same document, before fetching.
      if (params.has('token')) history.replaceState(null, '', location.pathname + location.search);
      let saved = '';
      try {
        if (allowed) {
          saved = sessionStorage.getItem('atlas-token') || '';
          if (fragment && !sample) sessionStorage.setItem('atlas-token', fragment);
        } else sessionStorage.removeItem('atlas-token');
      } catch {}
      // A fixture link stays offline even if there is a saved local session.
      const token = allowed && !sample ? fragment || saved : '';
      setConnection((previous) => ({
        revision: previous.revision + 1,
        token,
        initialized: true,
        canResume: allowed && sample && !!saved,
        localConnectionAllowed: allowed,
      }));
    }

    // A pasted URL or history traversal can change only the fragment. Handle
    // it before a router update can replace the URL. Scrubbing it makes the
    // following hashchange a no-op when the browser also emitted popstate.
    const onFragment = () => {
      if (new URLSearchParams(location.hash.slice(1)).has('token')) connect();
    };
    window.addEventListener('popstate', onFragment, true);
    window.addEventListener('hashchange', onFragment);
    connect();
    return () => {
      window.removeEventListener('popstate', onFragment, true);
      window.removeEventListener('hashchange', onFragment);
    };
  }, []);
  function disconnect() {
    try {
      sessionStorage.removeItem('atlas-token');
    } catch {}
    const url = new URL(location.href);
    url.searchParams.delete('receipt');
    history.replaceState(null, '', url.pathname + url.search);
    setConnection((previous) => ({
      ...previous,
      revision: previous.revision + 1,
      token: '',
      canResume: false,
    }));
  }
  return { ...connection, disconnect };
}

export function useLocalLedger(token: string) {
  return {
    state: useProjection('/api/v1/state', token, fixture, 5000, stateValid),
    graph: useProjection('/api/v1/graph', token, fixtureGraph, 8000, graphValid),
  };
}

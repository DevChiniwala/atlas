'use client';
import { useEffect, useRef, useState } from 'react';
import ReceiptCard from './ReceiptCard';
import { receiptValid } from '../validation';
import type { Receipt } from '../types';
export default function ReceiptLookup({ token, focus }: { token: string; focus: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [id, setID] = useState(''),
    [receipt, setReceipt] = useState<Receipt>(),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const [requested, setRequested] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const value = new URLSearchParams(location.search).get('receipt');
    if (value) {
      if (focus) heading.current?.focus();
      setID(value);
      setRequested(value);
    }
  }, [focus]);
  useEffect(() => {
    if (!requested) return;
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(requested)) {
      setError('Invalid receipt ID');
      return;
    }
    const controller = new AbortController();
    setBusy(true);
    setError('');
    setReceipt(undefined);
    async function fetchReceipt() {
      try {
        const r = await fetch(`/api/v1/receipts/${encodeURIComponent(requested)}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
        });
        if (!r.ok) throw Error(`Receipt returned ${r.status}`);
        const value = await r.json();
        if (!receiptValid(value) || value.id !== requested) throw Error('Invalid receipt response');
        if (!controller.signal.aborted) setReceipt(value);
      } catch (e) {
        if (!controller.signal.aborted)
          setError(e instanceof Error ? e.message : 'Receipt unavailable');
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    }
    fetchReceipt();
    return () => controller.abort();
  }, [requested, token, revision]);
  function load() {
    const url = new URL(location.href);
    const wanted = id.trim();
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(wanted)) {
      setError('Invalid receipt ID');
      return;
    }
    setID(wanted);
    url.searchParams.set('receipt', wanted);
    history.replaceState(null, '', url.pathname + url.search);
    setRequested(wanted);
    setRevision((n) => n + 1);
  }
  return (
    <section className="panel atlas-lookup">
      <h2 ref={heading} tabIndex={-1} id="lookup-heading">
        Find a durable receipt
      </h2>
      <p>Look up a saved receipt, even after the local server restarts.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy && id.trim()) load();
        }}
      >
        <label>
          Receipt ID
          <input
            value={id}
            onChange={(e) => {
              if (requested) {
                const url = new URL(location.href);
                url.searchParams.delete('receipt');
                history.replaceState(null, '', url.pathname + url.search);
                setRequested('');
              }
              setID(e.target.value);
              setError('');
              setReceipt(undefined);
            }}
            disabled={busy}
          />
        </label>
        <button type="submit" className="theme" disabled={busy || !id.trim()}>
          {busy ? 'Loading…' : 'Load receipt'}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {receipt && <ReceiptCard receipt={receipt} />}
    </section>
  );
}

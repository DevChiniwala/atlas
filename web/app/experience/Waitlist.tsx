'use client';
import { type FormEvent, useState } from 'react';
import './waitlist.css';

export default function Waitlist() {
  const [state, setState] = useState<'idle' | 'pending' | 'joined' | 'error'>('idle');
  const [message, setMessage] = useState('');
  async function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === 'pending') return;
    const data = new FormData(event.currentTarget);
    setMessage('');
    setState('pending');
    try {
      const r = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: data.get('email') }),
        signal: AbortSignal.timeout(12000),
        redirect: 'error',
      });
      if (!r.ok) {
        setMessage(
          r.status === 400
            ? 'Please enter a valid email address.'
            : 'Could not save your signup right now. Please try again.',
        );
        setState('error');
        return;
      }
      if (
        !r.headers.get('content-type')?.includes('application/json') ||
        (await r.json())?.ok !== true
      ) {
        throw new Error('Signup was not confirmed');
      }
      setState('joined');
    } catch {
      setMessage('Could not save your signup right now. Please try again.');
      setState('error');
    }
  }
  return (
    <section className="atlas-waitlist" id="waitlist" aria-labelledby="waitlist-title">
      <div className="experience-wrap waitlist-layout">
        <div>
          <span className="experience-eyebrow">Early access</span>
          <h2 id="waitlist-title">Get the next ATLAS updates.</h2>
          <p>
            Join the waitlist for beta updates and early access invites as new features roll out.
          </p>
        </div>
        <div className="waitlist-box">
          {state === 'joined' ? (
            <div className="waitlist-success" role="status">
              <strong>You’re on the waitlist.</strong>
              <p>Thanks for signing up for ATLAS.</p>
            </div>
          ) : (
            <form
              action="/api/waitlist"
              method="post"
              onSubmit={join}
              aria-busy={state === 'pending'}
            >
              <label htmlFor="waitlist-email">Email address</label>
              <div className="waitlist-fields">
                <input
                  id="waitlist-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  placeholder="you@example.com"
                  aria-describedby="waitlist-consent"
                />
                <button type="submit" disabled={state === 'pending'}>
                  {state === 'pending' ? 'Joining…' : 'Join the waitlist'}
                </button>
              </div>
              <p id="waitlist-consent">
                By joining, you agree to receive ATLAS beta updates and early access invites by
                email.
              </p>
              {state === 'error' && (
                <p className="waitlist-error" role="alert">
                  {message}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

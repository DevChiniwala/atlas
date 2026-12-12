'use client';
import { useState } from 'react';

export default function PolicySandbox() {
  const [check, setCheck] = useState('passed');
  const [matches, setMatches] = useState(true);
  const [approved, setApproved] = useState(true);
  const allowed = approved && matches && check === 'passed';
  const reason = !approved
    ? 'The policy is not approved.'
    : !matches
      ? 'The receipt belongs to a different candidate tree.'
      : check !== 'passed'
        ? 'The required check did not pass.'
        : 'The approved check passed on the exact candidate. Landing is still a separate action.';

  return (
    <section className="panel atlas-policy-sandbox">
      <div className="atlas-panel-head">
        <h2>Try the verification gate</h2>
        <span>Sandbox</span>
      </div>
      <p>
        Change an example input and watch the decision. Nothing here changes your repository or
        policy.
      </p>
      <fieldset>
        <legend>Illustrated gate inputs</legend>
        <label>
          Required typecheck
          <select value={check} onChange={(event) => setCheck(event.target.value)}>
            <option value="passed">Passed</option>
            <option value="failed">Failed</option>
            <option value="skipped">Skipped</option>
            <option value="timed-out">Timed out</option>
          </select>
        </label>
        <label>
          <input type="checkbox" checked={matches} onChange={(e) => setMatches(e.target.checked)} />{' '}
          Receipt matches the current candidate
        </label>
        <label>
          <input
            type="checkbox"
            checked={approved}
            onChange={(e) => setApproved(e.target.checked)}
          />{' '}
          Policy approved locally
        </label>
      </fieldset>
      <div
        className="policy-example-verdict"
        data-allowed={allowed}
        role="status"
        aria-atomic="true"
      >
        <strong>{allowed ? 'Eligible to land' : 'Landing blocked'}</strong>
        <span>{reason}</span>
      </div>
    </section>
  );
}

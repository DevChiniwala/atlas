"use client";
import { useEffect, useState } from "react";
export default function GraphEvidence({
  token,
  path,
  name,
}: {
  token: string;
  path: string;
  name: string;
}) {
  const [value, setValue] = useState<unknown>(),
    [error, setError] = useState("");
  useEffect(() => {
    const c = new AbortController();
    const query = new URLSearchParams({ path, name });
    Promise.all(
      ["affected", "coverage"].map(async (route) => {
        const r = await fetch(`/api/v1/graph/${route}?${query}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: c.signal,
        });
        if (!r.ok) throw Error(`Graph evidence returned ${r.status}`);
        return r.json();
      }),
    )
      .then(setValue)
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      });
    return () => c.abort();
  }, [token, path, name]);
  return (
    <details>
      <summary>Affected sessions and verification coverage</summary>
      {error ? (
        <p role="alert">{error}</p>
      ) : value ? (
        <pre>{JSON.stringify(value, null, 2)}</pre>
      ) : (
        <p>Loading recorded relationships…</p>
      )}
      <p>
        These are recorded relationships, not a guarantee of complete coverage.
      </p>
    </details>
  );
}

'use client';

import { useState } from 'react';

// Slice only the visible records. Jumping to a page never changes ledger totals.
export function usePageWindow<T>(records: T[], size: number) {
  const [requested, setPage] = useState(0);
  const pages = Math.ceil(records.length / size);
  const page = Math.max(0, Math.min(requested, pages - 1));
  const start = page * size;
  const items = records.slice(start, start + size);
  return { items, start, page, pages, setPage, total: records.length };
}

type Range = ReturnType<typeof usePageWindow>;
export function PageWindow({
  label,
  range,
  onChange,
}: {
  label: string;
  range: Range;
  onChange?: () => void;
}) {
  if (range.pages <= 1) return null;
  const select = (page: number) => {
    range.setPage(page);
    onChange?.();
  };
  return (
    <div className="atlas-page-window" role="group" aria-label={label}>
      <span role="status">
        {label} {range.start + 1}–{range.start + range.items.length} of {range.total}
      </span>
      <button
        type="button"
        className="theme"
        aria-label={`Previous ${label.toLowerCase()}`}
        disabled={range.page === 0}
        onClick={() => select(range.page - 1)}
      >
        Previous
      </button>
      <button
        type="button"
        className="theme"
        aria-label={`Next ${label.toLowerCase()}`}
        disabled={range.page + 1 >= range.pages}
        onClick={() => select(range.page + 1)}
      >
        Next
      </button>
    </div>
  );
}

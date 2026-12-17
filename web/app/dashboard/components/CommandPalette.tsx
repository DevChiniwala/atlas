'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Receipt } from '../types';

type Item = { id: string; group: string; label: string; detail: string; run: () => void };

export default function CommandPalette({
  sections,
  receipts,
  showSection,
  openReceipt,
}: {
  sections: string[];
  receipts: Receipt[];
  showSection: (name: string) => void;
  openReceipt: (id: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [shortcut, setShortcut] = useState('Ctrl K');
  function open() {
    setQuery('');
    setActive(0);
    if (!dialog.current?.open) dialog.current?.showModal();
    input.current?.focus();
  }
  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.userAgent)) setShortcut('⌘K');
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        open();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const items = useMemo<Item[]>(
    () => [
      ...sections.map((name) => ({
        id: 'section-' + name,
        group: 'Sections',
        label: name,
        detail: 'Go to section',
        run: () => showSection(name),
      })),
      ...receipts.slice(0, 50).map((receipt) => ({
        id: 'receipt-' + receipt.id,
        group: 'Receipts',
        label: receipt.id,
        detail: `${receipt.verdict} · ${receipt.reason}`,
        run: () => openReceipt(receipt.id),
      })),
    ],
    [sections, receipts, showSection, openReceipt],
  );
  const needle = query.trim().toLowerCase();
  const matches = needle
    ? items.filter((item) => (item.label + ' ' + item.detail).toLowerCase().includes(needle))
    : items;
  const current = Math.min(active, Math.max(matches.length - 1, 0));
  useEffect(() => {
    if (dialog.current?.open) {
      list.current?.children[current]?.scrollIntoView({ block: 'nearest' });
    }
  }, [current, query]);
  function choose(item?: Item) {
    if (!item) return;
    dialog.current?.close();
    item.run();
  }
  return (
    <>
      <button type="button" className="atlas-palette-open" aria-haspopup="dialog" onClick={open}>
        Jump to
        <kbd>{shortcut}</kbd>
      </button>
      <dialog
        ref={dialog}
        className="atlas-palette"
        aria-label="Jump to a section or receipt"
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close();
        }}
      >
        <input
          ref={input}
          type="search"
          role="combobox"
          aria-expanded="true"
          aria-controls="atlas-palette-list"
          aria-activedescendant={matches[current] ? 'atlas-palette-' + current : undefined}
          aria-label="Search sections and receipts"
          placeholder="Search sections and receipts"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setActive(Math.min(current + 1, Math.max(matches.length - 1, 0)));
            } else if (event.key === 'ArrowUp') {
              event.preventDefault();
              setActive(Math.max(current - 1, 0));
            } else if (event.key === 'Enter') {
              event.preventDefault();
              choose(matches[current]);
            }
          }}
        />
        <ul ref={list} id="atlas-palette-list" role="listbox" aria-label="Results">
          {matches.map((item, index) => (
            <li
              key={item.id}
              id={'atlas-palette-' + index}
              role="option"
              aria-selected={index === current}
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(item)}
            >
              <span className="atlas-palette-group">{item.group}</span>
              <b>{item.label}</b>
              <span className="atlas-palette-detail">{item.detail}</span>
            </li>
          ))}
        </ul>
        {!matches.length && <p className="atlas-palette-empty">Nothing matches.</p>}
        <p className="atlas-palette-hint">↑ ↓ to move · Enter to open · Esc to close</p>
      </dialog>
    </>
  );
}

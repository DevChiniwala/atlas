'use client';
import { type PointerEvent, useCallback, useEffect, useId, useRef, useState } from 'react';
import { landingEligible, scenarioAt } from './scenario';
import './product-lab.css';

const phases = [
  {
    title: 'Start',
    action: 'Run two sample agents',
    headline: 'One contract. Two agents.',
    detail:
      'Both agents start from the same version of AuthResponse. Watch what happens when they change different files.',
  },
  {
    title: 'Merge',
    action: 'Inspect the clean merge',
    headline: 'Each branch passes alone.',
    detail:
      'The backend renames userId. The client adds a reference to the old field. Git can combine the changes without a text conflict.',
  },
  {
    title: 'Trace',
    action: 'Verify the combined code',
    headline: 'The graph finds the shared contract.',
    detail:
      'The compiler can trace the client back to AuthResponse, even though the agents never edited the same file.',
  },
  {
    title: 'Block',
    action: 'Preview the repair',
    headline: 'Git clean. TypeScript fails.',
    detail:
      'The combined typecheck catches the missing userId property. This candidate cannot land through the gate.',
  },
  {
    title: 'Repair',
    action: 'Verify the repaired candidate',
    headline: 'Update the caller, not the evidence.',
    detail:
      'The client now reads subjectId. That changes the candidate tree, so the earlier receipt cannot be reused.',
  },
  {
    title: 'Reverify',
    action: 'Replay the sample',
    headline: 'A fresh receipt clears the gate.',
    detail:
      'The repaired candidate passes the illustrated typecheck. The receipt applies only to this tree, and landing is still a separate action.',
  },
] as const;

type LabNode = 'backend' | 'client' | 'gate';

export default function ProductLab({ deepLink = false }: { deepLink?: boolean }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [pinned, setPinned] = useState<LabNode>('gate');
  const [peek, setPeek] = useState<LabNode | null>(null);
  const panelId = useId();
  const lastLabStep = useRef<number | null>(null);
  useEffect(() => {
    if (!deepLink) return;
    const scene = Number(new URLSearchParams(location.search).get('scene'));
    if (Number.isInteger(scene) && scene >= 1 && scene <= phases.length) setIndex(scene - 1);
    const onScene = (event: Event) => {
      const change = (event as CustomEvent<{ scene: number; origin: string }>).detail;
      if (
        change?.origin === 'inspector' &&
        Number.isInteger(change.scene) &&
        change.scene >= 0 &&
        change.scene < phases.length
      ) {
        if (lastLabStep.current !== change.scene) setPlaying(false);
        lastLabStep.current = null;
        setIndex(change.scene);
      }
    };
    window.addEventListener('atlas:scenario-change', onScene);
    return () => window.removeEventListener('atlas:scenario-change', onScene);
  }, [deepLink]);
  const move = useCallback(
    (next: number) => {
      setIndex(next);
      if (deepLink) {
        lastLabStep.current = next;
        const url = new URL(location.href);
        url.searchParams.set('scene', String(next + 1));
        history.replaceState(null, '', url);
        window.dispatchEvent(
          new CustomEvent('atlas:scenario-change', { detail: { scene: next, origin: 'lab' } }),
        );
      }
    },
    [deepLink],
  );
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (index >= phases.length - 2) setPlaying(false);
      if (index < phases.length - 1) move(index + 1);
    }, 3700);
    return () => window.clearTimeout(timer);
  }, [playing, index, move]);
  function choose(next: number) {
    setPlaying(false);
    move(next);
  }
  const phase = phases[index];
  const candidate = scenarioAt(index);
  const eligible = landingEligible(candidate);
  const tag = eligible ? 'PASS' : index === 3 ? 'BLOCKED' : index === 4 ? 'REVERIFY' : 'PENDING';
  const backend = index > 0 ? 'Renamed to subjectId' : 'Exports userId';
  const consumer = index >= 4 ? 'Reads subjectId' : 'Reads userId';
  const receiptHref = eligible
    ? '/dashboard/?receipt=fixture-compatible'
    : index === 3
      ? '/dashboard/?receipt=fixture-incompatible'
      : '/dashboard/?view=Graph&sample=1';

  const nodeInfo = {
    backend: [
      'Backend · auth.ts',
      index
        ? 'The exported AuthResponse replaces userId with subjectId.'
        : 'The baseline AuthResponse still exports userId.',
    ],
    client: [
      'Client · consumer.ts',
      index >= 4
        ? 'The repaired client reads subjectId, matching the new contract.'
        : 'The client expects userId. That assumption breaks after the backend change.',
    ],
    gate: [
      'Verification gate',
      eligible
        ? 'The exact repaired tree passed the required check.'
        : index === 3
          ? 'The required typecheck failed on the combined tree.'
          : index === 4
            ? 'Changing the candidate invalidates the earlier receipt.'
            : 'No passing receipt exists yet. A clean merge alone cannot clear the gate.',
    ],
  } as const;
  const activeNode = peek ?? pinned;
  const node = (id: LabNode) => ({
    type: 'button' as const,
    'aria-controls': panelId,
    'aria-pressed': pinned === id,
    'data-active': activeNode === id,
    'data-node': id,
    onPointerEnter: (event: PointerEvent<HTMLButtonElement>) => {
      if (event.pointerType === 'mouse') setPeek(id);
    },
    onPointerLeave: () => setPeek(null),
    onFocus: () => setPeek(id),
    onBlur: () => setPeek(null),
    onClick: () => {
      setPinned(id);
      setPeek(null);
    },
  });

  function illuminate(e: PointerEvent<HTMLElement>) {
    if (
      e.pointerType !== 'mouse' ||
      !matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
        .matches
    )
      return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--lab-x', `${e.clientX - box.left}px`);
    e.currentTarget.style.setProperty('--lab-y', `${e.clientY - box.top}px`);
  }

  return (
    <section
      className="product-lab"
      id="atlas-lab"
      aria-label="Interactive ATLAS sample"
      data-state={tag.toLowerCase()}
      onPointerMove={illuminate}
    >
      <div className="lab-top">
        <strong>ATLAS / Integration lab</strong>
        <div className="lab-top-right">
          <span className="lab-sample">Interactive sample · No repository access</span>
          <button
            type="button"
            className="lab-play"
            onClick={() => {
              if (playing) setPlaying(false);
              else {
                if (index === phases.length - 1) move(0);
                setPlaying(true);
              }
            }}
          >
            {playing ? 'Pause walkthrough' : 'Play walkthrough'}
          </button>
        </div>
      </div>
      <ol className="lab-progress" aria-label="Product tour steps">
        {phases.map((entry, i) => (
          <li key={entry.title}>
            <button
              type="button"
              onClick={() => choose(i)}
              aria-current={i === index ? 'step' : undefined}
              data-complete={i < index}
            >
              <span>{String(i + 1).padStart(2, '0')}</span>
              {entry.title}
            </button>
          </li>
        ))}
      </ol>
      <div className="lab-stage">
        <div className="lab-story">
          <p className="lab-count">
            STEP {index + 1} / {phases.length}
          </p>
          <div aria-live="polite" aria-atomic="true">
            <h2>{phase.headline}</h2>
            <p>{phase.detail}</p>
          </div>
          <div className="lab-actions">
            <button
              type="button"
              className="lab-next"
              onClick={() => choose(index < phases.length - 1 ? index + 1 : 0)}
            >
              {phase.action}
            </button>
            {index > 0 && index < phases.length - 1 && (
              <button type="button" className="lab-back" onClick={() => choose(index - 1)}>
                Back
              </button>
            )}
          </div>
        </div>
        <div className="lab-visual">
          <div
            className="lab-graph"
            role="group"
            aria-label="Backend and client meet at the integration gate"
          >
            <div className="lab-inputs">
              <button className="lab-node" {...node('backend')}>
                <small>agent/auth</small>
                <b>Backend</b>
                <code>{backend}</code>
              </button>
              <button className="lab-node" {...node('client')}>
                <small>agent/client</small>
                <b>Client</b>
                <code>{consumer}</code>
              </button>
            </div>
            <svg aria-hidden="true" viewBox="0 0 72 100" preserveAspectRatio="none">
              <path
                className="lab-line"
                d="M0 14h23q13 0 13 13v11q0 12 12 12h24M0 86h23q13 0 13-13V62q0-12 12-12"
              />
              <path
                key={index}
                className="lab-flow"
                d="M0 14h23q13 0 13 13v11q0 12 12 12h24M0 86h23q13 0 13-13V62q0-12 12-12"
              />
            </svg>
            <button className="lab-node lab-gate" {...node('gate')}>
              <small>Integration gate</small>
              <b>{tag}</b>
              <code>{candidate.tree}</code>
            </button>
          </div>
          <div
            className="lab-node-inspector"
            role="region"
            id={panelId}
            aria-label="Graph node details"
          >
            <div key={`${activeNode}:${index}`} className="lab-node-detail">
              <strong>{nodeInfo[activeNode][0]}</strong>
              <span>{nodeInfo[activeNode][1]}</span>
            </div>
          </div>
          <p className="lab-instruction">Hover or focus to preview. Click or tap to pin.</p>
          <div className="lab-evidence">
            <span>
              {index === 3
                ? 'Receipt · Typecheck failed'
                : eligible
                  ? 'Receipt · Typecheck passed'
                  : index >= 2
                    ? 'Evidence · Compiler-bound reference'
                    : 'Evidence · Not checked yet'}
            </span>
            <a href={receiptHref}>
              {candidate.receipt ? 'Inspect sample receipt' : 'Open sample graph'}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

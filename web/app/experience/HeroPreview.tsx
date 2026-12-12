'use client';
import { useEffect, useReducer, useRef, useState } from 'react';
import ScenarioPanel, { panels, type Panel } from './ScenarioPanel';
import { scenarioAt, landingEligible, scenarioReducer, scenes } from './scenario';
export default function HeroPreview() {
  const [scenario, dispatch] = useReducer(scenarioReducer, scenarioAt(0));
  const step = scenario.scene,
    playing = scenario.playing;
  const [panel, setPanel] = useState<Panel>('Agents'),
    [node, setNode] = useState('AuthResponse');
  const [copied, setCopied] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const firstAddressSync = useRef(true);
  useEffect(() => {
    if (!location.pathname.startsWith('/demo')) return;
    const value = Number(new URLSearchParams(location.search).get('scene'));
    if (Number.isInteger(value) && value >= 1 && value <= 6)
      dispatch({ type: 'go', scene: value - 1 });
    const onScene = (event: Event) => {
      const change = (event as CustomEvent<{ scene: number; origin: string }>).detail;
      if (
        change?.origin === 'lab' &&
        Number.isInteger(change.scene) &&
        change.scene >= 0 &&
        change.scene < scenes.length
      ) {
        dispatch({ type: 'go', scene: change.scene });
      }
    };
    window.addEventListener('atlas:scenario-change', onScene);
    return () => window.removeEventListener('atlas:scenario-change', onScene);
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => dispatch({ type: 'tick' }), 4500);
    return () => clearInterval(timer);
  }, [playing]);
  useEffect(() => {
    if (location.pathname.startsWith('/demo')) {
      const url = new URL(location.href);
      const existing = Number(url.searchParams.get('scene'));
      const mayBeHydrating =
        firstAddressSync.current &&
        Number.isInteger(existing) &&
        existing >= 1 &&
        existing <= scenes.length &&
        existing !== step + 1;
      firstAddressSync.current = false;
      if (!mayBeHydrating) {
        url.searchParams.set('scene', String(step + 1));
        history.replaceState(null, '', url);
        window.dispatchEvent(
          new CustomEvent('atlas:scenario-change', {
            detail: { scene: step, origin: 'inspector' },
          }),
        );
      }
    }
    setCopied('');
  }, [step]);
  function go(next: number) {
    dispatch({ type: 'go', scene: next });
  }
  async function copyEvidence() {
    try {
      await navigator.clipboard.writeText(
        `ATLAS simulated example / scene ${step + 1}: ${scenes[step][0]}\n${scenes[step][2]}\nNo live verification performed.`,
      );
      setCopied('Example evidence copied');
    } catch {
      setCopied('Clipboard unavailable. Select the visible evidence to copy.');
    }
  }
  const scene = scenes[step];
  const eligible = landingEligible(scenario);
  return (
    <div
      className="preview-shell"
      id="example"
      onKeyDown={(e) => {
        if (dialog.current?.open || e.target instanceof HTMLInputElement) return;
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          go(step + 1);
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          go(step - 1);
        }
      }}
    >
      <div className="preview-bar">
        <b>atlas / demo-app</b>
        <span>Interactive example</span>
      </div>
      <div className="preview-steps" aria-label="Scenario chapters">
        {scenes.map((item, index) => (
          <button
            key={item[0]}
            aria-label={`Scene ${index + 1}: ${item[0]}`}
            aria-pressed={step === index}
            onClick={() => go(index)}
          >
            <span>0{index + 1}</span>
            {['Baseline', 'Branches', 'Contract', 'Failure', 'Repair', 'Reverify'][index]}
          </button>
        ))}
      </div>
      <div className="preview-layout">
        <nav aria-label="Example panels">
          {panels.map((name) => (
            <button key={name} aria-pressed={panel === name} onClick={() => setPanel(name)}>
              {name}
            </button>
          ))}
        </nav>
        <div className="preview-content">
          <h2>{scene[0]}</h2>
          <ScenarioPanel panel={panel} scenario={scenario} />
          <div className="preview-graph" aria-label="Sample contract relationship">
            {['Backend API', 'AuthResponse', 'Mobile client'].map((name, i) => (
              <span key={name}>
                {i > 0 && <span aria-hidden="true"> / </span>}
                <button
                  aria-pressed={node === name}
                  onClick={() => {
                    setNode(name);
                    setPanel('Graph');
                  }}
                >
                  {name}
                </button>
              </span>
            ))}
          </div>
          <p className="preview-evidence">
            <b>{node}</b> / {scene[2]}
          </p>
          <p className="preview-disclosure">
            Sample candidate: {scenario.tree}. Sample receipt:{' '}
            {scenario.receipt
              ? `${scenario.receipt.verdict} / ${scenario.receipt.tree}`
              : 'not issued'}
            .
          </p>
          <div className="preview-risk">{scene[1]}</div>
          <div className="preview-verdict">
            <span>
              Verification <b>{scenario.receipt?.verdict || 'Not run'}</b>
            </span>
            <strong>{eligible ? 'Eligible to land' : 'Landing blocked'}</strong>
          </div>
        </div>
      </div>
      <div className="preview-controls">
        <button disabled={step === 0} onClick={() => go(step - 1)}>
          Back
        </button>
        <span aria-live="polite">Scene {step + 1} / 6</span>
        <button onClick={() => go(step === 5 ? 0 : step + 1)}>
          {step === 5 ? 'Replay' : 'Next'}
        </button>
      </div>
      <div className="preview-chapters" aria-label="Scenario tools">
        <button onClick={() => dispatch({ type: playing ? 'pause' : 'play' })}>
          {playing ? 'Pause' : 'Play'}
        </button>
        <button onClick={() => dialog.current?.showModal()}>Inspect diff</button>
        <button onClick={copyEvidence}>Copy evidence</button>
      </div>
      <p role="status" className="preview-disclosure">
        {copied}
      </p>
      <dialog ref={dialog} className="example-dialog" aria-labelledby="diff-title">
        <h2 id="diff-title">Sample contract change</h2>
        <p>Illustrative source. No repository is read or modified.</p>
        <pre>
          {'- userId: string\n+ subjectId: string\n\nConsumer still reads: response.userId'}
        </pre>
        <p>
          The proposed consumer repair reads subjectId. It still requires a fresh combined check.
        </p>
        <button autoFocus onClick={() => dialog.current?.close()}>
          Close diff
        </button>
      </dialog>
    </div>
  );
}

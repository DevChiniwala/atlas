"use client";
import { useRef, useState } from "react";
const stages = [
  [
    "Detect",
    "Trace exported contracts to consumers across branches.",
    "atlas preflight agent/a agent/b",
    "CONTRACT_BREAK: consumer expects removed userId",
  ],
  [
    "Coordinate",
    "Review affected sessions and publish a revised intent.",
    "atlas graph affected auth.ts AuthResponse",
    "Agent intent is advisory; it cannot authorize landing.",
  ],
  [
    "Verify",
    "Execute the approved checks on the exact combined tree.",
    "atlas verify agent/a agent/b",
    "Missing, failed or skipped required checks prevent PASS.",
  ],
  [
    "Land",
    "Use a matching passing receipt for explicit staging integration.",
    "atlas land --receipt ID --target refs/heads/atlas/staging",
    "Changed inputs, target or policy invalidate the receipt.",
  ],
];
export default function Workflow() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  return (
    <>
      <div
        role="tablist"
        aria-label="Integration workflow"
        className="workflow-cards"
      >
        {stages.map(([name], i) => (
          <button
            role="tab"
            id={`workflow-${i}`}
            aria-controls="workflow-detail"
            aria-selected={active === i}
            tabIndex={active === i ? 0 : -1}
            ref={(element) => {
              tabs.current[i] = element;
            }}
            key={name}
            onClick={() => setActive(i)}
            onKeyDown={(e) => {
              let next = i;
              if (e.key === "ArrowRight") next = (i + 1) % 4;
              else if (e.key === "ArrowLeft") next = (i + 3) % 4;
              else if (e.key === "Home") next = 0;
              else if (e.key === "End") next = 3;
              else return;
              e.preventDefault();
              setActive(next);
              tabs.current[next]?.focus();
            }}
          >
            <span className="stage-number">0{i + 1}</span>
            <h3>{name}</h3>
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id="workflow-detail"
        aria-labelledby={`workflow-${active}`}
        tabIndex={0}
        className="workflow-detail"
      >
        <p>{stages[active][1]}</p>
        <pre>{stages[active][2]}</pre>
        <p>{stages[active][3]}</p>
        <a className="text-link" href={`/demo/?scene=${[3, 5, 4, 6][active]}`}>
          Explore this stage in the sample
        </a>
      </div>
    </>
  );
}

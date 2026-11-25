import { landingEligible, scenes, type Scenario } from "./scenario";
export const panels = [
  "Agents",
  "Graph",
  "Conflicts",
  "Verify",
  "Merge",
  "Activity",
] as const;
export type Panel = (typeof panels)[number];
export default function ScenarioPanel({
  panel,
  scenario,
}: {
  panel: Panel;
  scenario: Scenario;
}) {
  const { scene, receipt, tree } = scenario;
  switch (panel) {
    case "Agents":
      return (
        <div className="agent-pair">
          {[
            ["Claude Code", "API contract / agent/auth"],
            ["Codex", "Consumer / agent/client"],
          ].map(([name, task]) => (
            <div key={name}>
              <b>{name}</b>
              <small>{task}</small>
              <span>
                {scene === 0
                  ? "Ready"
                  : scene === 4
                    ? "Repair under review; prior checks do not cover it"
                    : "Isolated branch PASS / sample"}
              </span>
            </div>
          ))}
        </div>
      );
    case "Graph":
      return (
        <div className="preview-detail">
          <h3>Contract relationship</h3>
          <p>
            <code>consumer.ts</code> references <code>AuthResponse</code> in{" "}
            <code>auth.ts</code>.
          </p>
          <p>
            {scene >= 4
              ? "Proposed reference: subjectId."
              : "Consumer reference: userId."}{" "}
            {scene >= 1 ? "API property: subjectId." : "API property: userId."}
          </p>
          <p>
            Different files, one shared contract. A clean textual merge does not
            check this dependency.
          </p>
        </div>
      );
    case "Conflicts":
      return (
        <div className="preview-detail">
          <h3>{scenes[scene][1]}</h3>
          <pre>
            {scene === 0
              ? "No branch changes yet."
              : scene >= 4
                ? "- response.userId\n+ response.subjectId"
                : "auth.ts: userId removed\nconsumer.ts: response.userId still referenced"}
          </pre>
          <p>{scenes[scene][2]}</p>
        </div>
      );
    case "Verify":
      return (
        <div className="preview-detail">
          <h3>Combined candidate checks</h3>
          <p>
            Git merge:{" "}
            {scene >= 3 ? "no textual conflict / sample" : "not yet simulated"}
          </p>
          <pre>
            {receipt
              ? `${receipt.command}\nExit: ${receipt.exit}\nResult: ${receipt.verdict}\nChecked tree: ${receipt.tree}`
              : "No receipt for this candidate. Verification has not run."}
          </pre>
        </div>
      );
    case "Merge":
      return (
        <div className="preview-detail">
          <h3>Controlled landing</h3>
          <p>
            {landingEligible(scenario)
              ? "Eligible to land in this example."
              : "Landing blocked. A matching passing receipt is required."}
          </p>
          <p>
            Candidate: <code>{tree}</code>
          </p>
          <p>
            Real landing is a separate explicit CLI action to an ATLAS staging
            ref. This demo cannot update Git refs.
          </p>
        </div>
      );
    case "Activity":
      return (
        <div className="preview-detail">
          <h3>Sample event transcript</h3>
          <ol>
            {scenes.slice(0, scene + 1).map(([title], index) => (
              <li key={title}>
                Step {index + 1}: {title}
              </li>
            ))}
          </ol>
          <details>
            <summary>Sample receipt object</summary>
            <pre>{JSON.stringify(receipt, null, 2)}</pre>
          </details>
        </div>
      );
  }
}

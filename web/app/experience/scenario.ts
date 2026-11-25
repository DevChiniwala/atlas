export type SampleReceipt = {
  tree: string;
  verdict: "PASS" | "FAIL";
  command: string;
  exit: number;
};
export type Scenario = {
  scene: number;
  tree: string;
  receipt: SampleReceipt | null;
  playing: boolean;
};
export type Action =
  | { type: "go"; scene: number }
  | { type: "play" }
  | { type: "pause" }
  | { type: "tick" };
export const scenes = [
  [
    "Start with one shared contract",
    "No change observed",
    "Two isolated worktrees start from the same AuthResponse contract.",
  ],
  [
    "Two branches pass independently",
    "Combined result unknown",
    "The API branch renames userId. The client branch adds a consumer of userId.",
  ],
  [
    "Follow the changed dependency",
    "Potential incompatibility",
    "AuthResponse changed while consumer.ts still expects the old property.",
  ],
  [
    "Git clean. Combined check failed.",
    "Verified failing / sample",
    "consumer.ts: Property 'userId' does not exist on type 'AuthResponse'.",
  ],
  [
    "Review a coordinated repair",
    "Repair proposed",
    "The proposed consumer reads subjectId. The changed tree requires a new verification.",
  ],
  [
    "Reverify the combined result",
    "Resolved / sample",
    "The illustrated repaired candidate passes its declared typecheck. No repository is modified.",
  ],
] as const;
export function scenarioAt(scene: number): Scenario {
  const index = Number.isFinite(scene)
    ? Math.max(0, Math.min(5, Math.trunc(scene)))
    : 0;
  const tree =
    index === 0
      ? "sample-base-tree"
      : index >= 4
        ? "sample-repaired-tree"
        : "sample-conflicting-tree";
  return {
    scene: index,
    tree,
    playing: false,
    receipt:
      index === 3 || index === 5
        ? {
            tree,
            verdict: index === 5 ? "PASS" : "FAIL",
            command: "tsc --strict --noEmit auth.ts consumer.ts",
            exit: index === 5 ? 0 : 2,
          }
        : null,
  };
}
export function landingEligible(state: Scenario): boolean {
  return (
    state.receipt?.verdict === "PASS" &&
    state.receipt.exit === 0 &&
    state.receipt.tree === state.tree
  );
}
export function scenarioReducer(state: Scenario, action: Action): Scenario {
  switch (action.type) {
    case "go":
      return scenarioAt(action.scene);
    case "pause":
      return { ...state, playing: false };
    case "play":
      return { ...(state.scene === 5 ? scenarioAt(0) : state), playing: true };
    case "tick":
      return state.playing
        ? { ...scenarioAt(state.scene + 1), playing: state.scene < 4 }
        : state;
  }
}

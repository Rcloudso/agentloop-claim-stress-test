import { UserVisibleError } from "../errors.js";
import type { CaseState } from "../types.js";

const allowedTransitions: Record<CaseState, CaseState[]> = {
  intake: ["lens_selected"],
  lens_selected: ["clarifying"],
  clarifying: ["clarifying", "clarified"],
  clarified: ["argument_mapped"],
  argument_mapped: ["attacked"],
  attacked: ["patched"],
  patched: ["judged"],
  judged: [],
};

export function assertTransition(from: CaseState, to: CaseState): void {
  if (!allowedTransitions[from].includes(to)) {
    throw new UserVisibleError(`Invalid state transition: ${from} -> ${to}`);
  }
}

export function nextAutomaticState(state: CaseState): CaseState | null {
  switch (state) {
    case "clarified":
      return "argument_mapped";
    case "argument_mapped":
      return "attacked";
    case "attacked":
      return "patched";
    case "patched":
      return "judged";
    default:
      return null;
  }
}

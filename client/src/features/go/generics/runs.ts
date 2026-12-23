import type { RunSpec } from "../core/records";

export const RUNS = {
  first: { step: "step-12-generics", cmd: "go run .", practice: true },
  second: {
    step: "step-12-generics",
    cmd: "go run .",
    practice: true,
    thenPost: "bread",
  },
} satisfies Record<string, RunSpec>;

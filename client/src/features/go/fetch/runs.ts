import type { RunSpec } from "../core/records";

export const RUNS = {
  fetch: { step: "step-09-fetch", cmd: "go run .", practice: true },
  closed: { step: "step-09-fetch", cmd: "go run .", practice: false },
} satisfies Record<string, RunSpec>;

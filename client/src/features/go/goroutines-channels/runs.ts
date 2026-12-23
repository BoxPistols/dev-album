import type { RunSpec } from "../core/records";

export const RUNS = {
  parallel: {
    step: "step-10-goroutines-channels",
    cmd: "go run .",
    practice: true,
  },
} satisfies Record<string, RunSpec>;

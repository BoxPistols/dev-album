import type { RunSpec } from "../core/records";

export const RUNS = {
  watch: {
    step: "step-15-notify",
    cmd: "go run . -every 10s",
    practice: true,
    stopAfter: 13,
  },
} satisfies Record<string, RunSpec>;

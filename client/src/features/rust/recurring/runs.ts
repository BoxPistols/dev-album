import type { RunSpec } from "../core/records";

export const RUNS = {
  recurring: { step: "step-11-recurring", cmd: "cargo run -- sample.csv" },
} satisfies Record<string, RunSpec>;

import type { RunSpec } from "../core/records";

export const RUNS = {
  totals: { step: "step-10-totals", cmd: "cargo run -- sample.csv" },
} satisfies Record<string, RunSpec>;

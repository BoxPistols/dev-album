import type { RunSpec } from "../core/records";

export const RUNS = {
  ago: { step: "step-03-syntax", cmd: "go run ." },
} satisfies Record<string, RunSpec>;

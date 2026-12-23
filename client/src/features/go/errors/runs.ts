import type { RunSpec } from "../core/records";

export const RUNS = {
  stopped: {
    step: "step-07-interfaces",
    cmd: "go run .",
    patch: [{ file: "sites.txt", copyOf: "step-08-errors/sites.txt" }],
  },
  reasons: { step: "step-08-errors", cmd: "go run ." },
} satisfies Record<string, RunSpec>;

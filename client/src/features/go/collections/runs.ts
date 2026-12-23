import type { RunSpec } from "../core/records";

export const RUNS = {
  fresh: { step: "step-05-collections", cmd: "go run ." },
} satisfies Record<string, RunSpec>;

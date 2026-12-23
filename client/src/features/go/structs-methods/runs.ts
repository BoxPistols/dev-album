import type { RunSpec } from "../core/records";

export const RUNS = {
  rss: { step: "step-06-structs-methods", cmd: "go run ." },
} satisfies Record<string, RunSpec>;

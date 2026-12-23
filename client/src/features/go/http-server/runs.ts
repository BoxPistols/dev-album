import type { RunSpec } from "../core/records";

export const RUNS = {
  serve: { step: "step-14-http-server", cmd: "go run .", stopAfter: 2 },
} satisfies Record<string, RunSpec>;

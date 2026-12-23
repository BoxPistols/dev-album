import type { RunSpec } from "../core/records";

export const RUNS = {
  test: { step: "koshin", cmd: "go test -v -run Links" },
} satisfies Record<string, RunSpec>;

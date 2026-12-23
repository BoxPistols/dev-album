import type { RunSpec } from "../core/records";

export const RUNS = {
  sites: { step: "step-04-functions", cmd: "go run ." },
  noFile: {
    step: "step-04-functions",
    cmd: "go run .",
    patch: [{ file: "main.go", from: '"sites.txt"', to: '"site.txt"' }],
  },
} satisfies Record<string, RunSpec>;

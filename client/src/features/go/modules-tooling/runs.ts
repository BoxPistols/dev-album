import type { RunSpec } from "../core/records";

export const RUNS = {
  tidy: { step: "step-16-modules-tooling", cmd: "go vet" },
  test: { step: "step-16-modules-tooling", cmd: "go test" },
  help: { step: "step-16-modules-tooling", cmd: "go run . -help" },
  here: {
    step: "step-16-modules-tooling",
    cmd: "go run . -dir .",
    practice: true,
    stopAfter: 3,
  },
} satisfies Record<string, RunSpec>;

import type { RunSpec } from "../core/records";

export const RUNS = {
  three: { step: "step-07-interfaces", cmd: "go run ." },
  before: {
    step: "step-06-structs-methods",
    cmd: "go run .",
    patch: [
      { file: "main.go", from: "sites[0]", to: "sites[1]" },
      {
        file: "samples/library.xml",
        copyOf: "step-07-interfaces/samples/library.xml",
      },
    ],
  },
} satisfies Record<string, RunSpec>;

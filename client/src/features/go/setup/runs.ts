import type { RunSpec } from "../core/records";

export const RUNS = {
  version: { step: "step-02-setup", cmd: "go version" },
  init: { step: "step-02-setup", cmd: "go mod init koshin" },
  hello: { step: "step-02-setup", cmd: "go run ." },
} satisfies Record<string, RunSpec>;

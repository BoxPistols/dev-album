import type { RunSpec } from "../core/records";

export const RUNS = {
  /** 前のページのコードのまま、明細だけを入れ替えて動かす */
  stopped: {
    step: "step-06-struct",
    cmd: "cargo run",
    patch: [{ file: "sample.csv", copyOf: "step-07-option/sample.csv" }],
  },
  skipped: { step: "step-07-option", cmd: "cargo run" },
} satisfies Record<string, RunSpec>;

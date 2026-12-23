import type { RunSpec } from "../core/records";

export const RUNS = {
  // --libが無いと、main.rsとドキュメントの、0件の結果も出る
  test: {
    step: "step-14-page",
    cmd: "cargo test --lib",
    patch: [{ file: "src/summary.rs", copyOf: "meisai/src/summary.rs" }],
  },
  sample: { step: "meisai", cmd: "cargo run -- sample.csv" },
  // 数字だけの日付を読めるようにしたあと
  dates: { step: "meisai", cmd: "cargo test --lib csv" },
} satisfies Record<string, RunSpec>;

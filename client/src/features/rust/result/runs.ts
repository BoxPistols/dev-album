import type { Patch, RunSpec } from "../core/records";

/** ページに載せる明細と同じファイルを、読者のプロジェクトに置く */
const cardB: Patch = {
  file: "card-b.csv",
  copyOf: "../../client/src/features/rust/result/card-b.csv",
};
const readCardB: Patch = {
  file: "src/main.rs",
  from: "../sample.csv",
  to: "../card-b.csv",
};

export const RUNS = {
  skipped: {
    step: "step-07-option",
    cmd: "cargo run",
    patch: [cardB, readCardB],
  },
  found: {
    step: "step-08-result",
    cmd: "cargo run",
    patch: [cardB, readCardB],
  },
  missing: {
    step: "step-08-result",
    cmd: "cargo run",
    patch: [
      cardB,
      { file: "card-b.csv", from: "ご利用金額(円)", to: "お支払い" },
      readCardB,
    ],
  },
} satisfies Record<string, RunSpec>;

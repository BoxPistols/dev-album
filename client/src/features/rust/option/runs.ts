import type { RunSpec } from "../core/records";
import { lineOf, type Cells } from "./check";

const READABLE: Cells = { date: "2026/9/1", shop: "店", yen: "1" };

/** 図とRustに同じ行を読ませて、結果を比べる。1つの欄だけを変えたものと、2つを変えたもの */
export const TRIED: Cells[] = [
  ...[
    "2026/9/1",
    "2026年10月5日",
    " 2026-12-31",
    "2026-13-01",
    "2026",
    "20261005",
    "261005",
    "合計",
    "",
  ].map((date) => ({ ...READABLE, date })),
  ...["本, 雑誌のあおぞら", '"', "  "].map((shop) => ({ ...READABLE, shop })),
  ...["¥1,280", "1280円", "-300", "無料", "1.5", "9".repeat(30)].map((yen) => ({
    ...READABLE,
    yen,
  })),
  { date: "合計", shop: "", yen: "107,250" },
  { date: "20261005", shop: "店", yen: "無料" },
];

export const RUNS = {
  /** 前のページのコードのまま、明細だけを入れ替えて動かす */
  stopped: {
    step: "step-06-struct",
    cmd: "cargo run",
    patch: [{ file: "sample.csv", copyOf: "step-07-option/sample.csv" }],
  },
  skipped: { step: "step-07-option", cmd: "cargo run" },
  // 図の結果と比べるための記録。ページには出さない
  tried: {
    step: "step-07-option",
    cmd: "cargo run",
    patch: [
      {
        file: "src/main.rs",
        from: `    let text = include_str!("../sample.csv");
    show(&csv::parse(text));
`,
        to: `    for line in ${JSON.stringify(TRIED.map(lineOf))} {
        let rows = csv::parse(&format!("日付,店名,金額\\n{line}")).rows;
        println!("{:?}", rows.first().map(|row| (&row.shop, row.month, row.yen)));
    }
    show(&csv::parse(""));
`,
      },
    ],
  },
} satisfies Record<string, RunSpec>;

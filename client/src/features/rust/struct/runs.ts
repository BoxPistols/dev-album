import type { RunSpec } from "../core/records";

export const RUNS = {
  total: { step: "step-06-struct", cmd: "cargo run" },
  /** 図（RowMapper）の値を、実物のread_rowと比べるための実行 */
  debug: {
    step: "step-06-struct",
    cmd: "cargo run",
    patch: [
      {
        file: "src/main.rs",
        from: '円 {}", row.month.label()',
        to: '円 {} {row:?}", row.month.label()',
      },
    ],
  },
} satisfies Record<string, RunSpec>;

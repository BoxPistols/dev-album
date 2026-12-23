import type { Patch, RunSpec } from "../core/records";

const step = "step-12-tests";
const cmd = "cargo test";
const SUMMARY = "src/summary.rs";
const CSV = "src/csv.rs";

/** テストの関数の書き出し */
const head = (name: string, attribute = "test") =>
  `#[${attribute}]\n    fn ${name}() {`;

/** テストを、行の数を変えずに外す */
const skip = (name: string): Patch => ({
  file: SUMMARY,
  from: head(name),
  to: head(name, "cfg(any())"),
});

/** はじめに書くのは、年をまたぐテストだけ。あとで足す3つを外す */
const FIRST_TEST: Patch[] = [
  {
    file: SUMMARY,
    from: `    ${head("月と店ごとに合計する")}
        let rows = [
            row(2026, 11, "喫茶", 300),
            row(2026, 10, "喫茶", 500),
            row(2026, 10, "書店", 1200),
            row(2026, 10, "書店", -200),
        ];
        let names = |totals: Vec<Total>| -> Vec<(String, i64)> {
            totals.into_iter().map(|t| (t.name, t.yen)).collect()
        };
        assert_eq!(
            names(total_by_month(&rows)),
            [("2026-10".to_string(), 1500), ("2026-11".to_string(), 300)]
        );
        assert_eq!(
            names(total_by_shop(&rows)),
            [("書店".to_string(), 1000), ("喫茶".to_string(), 800)]
        );
    }

`,
    to: "",
  },
  skip("間が空いた支払いは数えない"),
  skip("終わった支払いは出さない"),
];

const broken = (change: { file: string; from: string; to: string }) => ({
  step,
  cmd,
  patch: [change],
});

export const RUNS = {
  // previousを直す前。csv.rsは前のページのまま
  failing: {
    step,
    cmd,
    patch: [
      ...FIRST_TEST,
      { file: CSV, copyOf: "step-11-recurring/src/csv.rs" },
    ],
  },
  // previousを直したところ。csv.rsのテストも、あとで足す
  fixed: {
    step,
    cmd,
    patch: [
      ...FIRST_TEST,
      { file: CSV, from: "#[cfg(test)]", to: "#[cfg(any())]" },
    ],
  },
  all: { step, cmd },
  // 決まりを1つずつ壊し、どのテストが失敗するかを見る
  months: broken({
    file: SUMMARY,
    from: "const MIN_MONTHS: usize = 3;",
    to: "const MIN_MONTHS: usize = 2;",
  }),
  ended: broken({
    file: SUMMARY,
    from: "if run >= MIN_MONTHS && last >= latest.previous() {",
    to: "if run >= MIN_MONTHS && last <= latest {",
  }),
  refund: broken({
    file: SUMMARY,
    from: "for row in rows {",
    to: "for row in rows.iter().filter(|row| row.yen > 0) {",
  }),
  comma: broken({
    file: CSV,
    from: `cell.replace([',', '¥', '￥', '円', ' '], "")`,
    to: `cell.replace(['¥', '￥', '円', ' '], "")`,
  }),
} satisfies Record<string, RunSpec>;

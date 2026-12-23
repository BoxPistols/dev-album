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
  skip("月と店ごとに合計する"),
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
    from: String.raw`cell.replace([',', '¥', '\\', '￥', '円', ' '], "")`,
    to: String.raw`cell.replace(['¥', '\\', '￥', '円', ' '], "")`,
  }),
} satisfies Record<string, RunSpec>;

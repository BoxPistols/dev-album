import { withOutputs, withResults } from "../core/records";
import { stepFiles } from "../core/step-files";
import type { Fix } from "../ui/FixLab";
import { readOutcomes } from "./outcome";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";
import { SOURCES } from "./snippets";

const snippets = withResults(SOURCES, recorded);
export const RUNS = withOutputs(SPECS, recorded);

export const FILES = stepFiles(
  import.meta.glob<string>("@tutorials/rust/step-12-tests/**/*.{rs,toml,csv}", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
  import.meta.glob<string>(
    "@tutorials/rust/step-11-recurring/**/*.{rs,toml,csv}",
    { query: "?raw", import: "default", eager: true },
  ),
);

/** 決まりを1つずつ壊したときの、変えたところ・テストの結果・アプリで起きること */
export const BOARDS = [
  {
    label: "変えない",
    run: RUNS.all,
    note: "7つの決まりが、どれも守られています。",
  },
  {
    label: "2か月でも数える",
    run: RUNS.months,
    note: "9月が空いている喫茶の支払いが、毎月の支払いとして出てしまいます。",
  },
  {
    label: "終わった支払いも出す",
    run: RUNS.ended,
    note: "8月で終わった音楽の支払いが、いまも続いているものとして出てしまいます。",
  },
  {
    label: "返金を合計に入れない",
    run: RUNS.refund,
    note: "書店から返ってきた200円が引かれず、10月の合計が200円多くなります。",
  },
  {
    label: "カンマを取らない",
    run: RUNS.comma,
    note: "1,280円の行が数として読めず、飛ばされてしまいます。",
  },
].map(({ label, run, note }) => ({
  label,
  note,
  change: run.patch?.find((patch) => "from" in patch),
  tests: readOutcomes(run.output),
}));

const NAME = "年をまたいで続く支払いを見つける";

/** テストの書き方を、TypeScriptで書くときと並べる */
export const PAIRS = [
  {
    ts: `test("${NAME}", () => {\n  …\n});`,
    rust: `#[test]\nfn ${NAME}() {\n    …\n}`,
  },
  {
    ts: "expect(actual).toEqual(expected);",
    rust: "assert_eq!(actual, expected);",
  },
];

export const FIXES = {
  compare: {
    title: "演習: 合計どうしを比べる",
    broken: snippets.fixCompare,
    question: "店の名前と金額の両方を比べるには、どう直す？",
    choices: [
      {
        snippet: snippets.fixCompareEq,
        label: "Totalに#[derive(PartialEq)]を付ける",
        why: "比べられるようになった。assert_eq!は、違ったときに両方の値を表示するので、表示のためのDebugも要る。",
      },
      {
        snippet: snippets.fixCompareYen,
        label: "assert!(actual.yen == expected.yen)と書く",
        why: "数は初めから比べられるので、動く。ただし、店の名前は比べていないので、違っていても通ってしまう。",
      },
      {
        snippet: snippets.fixCompareDebug,
        label: "Totalに#[derive(Debug, PartialEq)]を付ける",
        why: "すべての項目を比べる。違ったときは、実際の値と期待した値を並べて表示する。",
      },
    ],
  },
} satisfies Record<string, Fix>;

import { withOutputs, withResults } from "../core/records";
import { stepFiles } from "../core/step-files";
import type { Fix } from "../ui/FixLab";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";
import { SOURCES } from "./snippets";

const snippets = withResults(SOURCES, recorded);
export const RUNS = withOutputs(SPECS, recorded);

export const FILES = stepFiles(
  import.meta.glob<string>(
    [
      "@tutorials/rust/meisai/**/*.{rs,toml,csv,html,css,js}",
      // wasm-packとcargoが作るファイル
      "!@tutorials/rust/meisai/docs/pkg/**",
      "!@tutorials/rust/meisai/target/**",
    ],
    { query: "?raw", import: "default", eager: true },
  ),
  import.meta.glob<string>(
    "@tutorials/rust/step-14-page/**/*.{rs,toml,csv,html,css,js}",
    { query: "?raw", import: "default", eager: true },
  ),
);

export const FIXES = {
  raise: {
    title: "演習: 借りた金額を、結果に入れる",
    broken: snippets.fixRaise,
    question: "Raiseに金額を入れるには、どう直す？",
    choices: [
      {
        snippet: snippets.fixRaiseMove,
        label: "2つのforを、どちらもin pricesにする",
        why: "外側のforがpricesを受け取り、持ち主になる。そのため、内側のforでは使えない。同じものを2回見るときは、借りて回す。",
      },
      {
        snippet: snippets.fixRaiseRef,
        label: "Raiseのbeforeとafterを&i64にする",
        why: "借りた値を持つ型には、いつまで借りられるかの印も書くことになる。数は小さいので、借りずに値を持つほうが簡単になる。",
      },
      {
        snippet: snippets.fixRaiseStar,
        label: "before: *before, after: *afterにする",
        why: "*を付けると、借りている先の数を取り出せる。数はコピーされるので、pricesはそのまま残る。",
      },
    ],
  },
} satisfies Record<string, Fix>;

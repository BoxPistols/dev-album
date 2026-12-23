import { withOutputs, withResults } from "../core/records";
import { stepFiles } from "../core/step-files";
import type { Fix } from "../ui/FixLab";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";
import { SOURCES } from "./snippets";

export const SNIPPETS = withResults(SOURCES, recorded);
export const RUNS = withOutputs(SPECS, recorded);

export const FILES = stepFiles(
  import.meta.glob<string>(
    "@tutorials/rust/step-07-option/**/*.{rs,toml,csv}",
    { query: "?raw", import: "default", eager: true },
  ),
  import.meta.glob<string>(
    "@tutorials/rust/step-06-struct/**/*.{rs,toml,csv}",
    { query: "?raw", import: "default", eager: true },
  ),
);

export const FIXES = {
  sum: {
    title: "演習: 読めた金額だけを数えて足す",
    broken: SNIPPETS.fixSum,
    question: "read_yenの結果を、どう取り出す？",
    choices: [
      {
        snippet: SNIPPETS.fixSumUnwrap,
        label: "unwrap()で取り出す",
        why: "「合計」は数にならないのでNoneになる。unwrap()は、Noneのとき、プログラムを止める。",
      },
      {
        snippet: SNIPPETS.fixSumZero,
        label: "unwrap_or(0)で取り出す",
        why: "Noneの代わりに0を使うので止まらない。ただし、読めない行も1件に数え、0円の支払いと区別が付かなくなる。",
      },
      {
        snippet: SNIPPETS.fixSumIfLet,
        label: "if let Some(yen)で取り出す",
        why: "Someのときだけ、中身をyenに取り出して{ }の中を動かす。読めた2件だけを数えて足せる。",
      },
    ],
  },
} satisfies Record<string, Fix>;

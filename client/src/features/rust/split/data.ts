import { withOutputs, withResults } from "../core/records";
import type { Fix } from "@/features/course/ui/FixLab";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";
import { SOURCES } from "./snippets";

export const SNIPPETS = withResults(SOURCES, recorded);
export const RUNS = withOutputs(SPECS, recorded);

export const FIXES = {
  match: {
    title: "演習: 金額から数字だけを取り出す",
    broken: SNIPPETS.fixMatch,
    question: "matchに、どの行を足す？",
    choices: [
      {
        snippet: SNIPPETS.fixMatchComma,
        label: "',' => {}",
        why: "カンマの扱いは決まったが、「円」やほかの文字が残っている。matchは、来るかもしれない値を全部書くまで通らない。",
      },
      {
        snippet: SNIPPETS.fixMatchBoth,
        label: "',' | '円' => {}",
        why: "「1,280円」に出てくる文字は、これで足りる。それでも通らないのは、来るかもしれない文字を、コンパイラーがcharという型だけで判断するため。",
      },
      {
        snippet: SNIPPETS.fixMatchRest,
        label: "_ => {}",
        why: "_は「ここまでに書いた以外の全部」。何もしないなら{}と書く。",
      },
    ],
  },
} satisfies Record<string, Fix>;

import type { Fix } from "@/features/course/ui/FixLab";
import { withOutputs, withResults } from "../core/records";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";
import { SOURCES } from "./snippets";

const snippets = withResults(SOURCES, recorded);
export const RUNS = withOutputs(SPECS, recorded);

export const FIXES = {
  cancel: {
    title: "演習: cancelを使う",
    broken: snippets.fixCancel,
    question: "WithTimeoutが返したcancelを、どう使う？",
    choices: [
      {
        snippet: snippets.fixCancelNow,
        label: "すぐ下でcancel()を呼ぶ",
        why: "取りに行く前に、取り消してしまう。fetchは、取り消されたという理由を返す。",
      },
      {
        snippet: snippets.fixCancelBlank,
        label: "ctx, _ := で捨てる",
        why: "動くが、読み終わったあとも、時間を計る仕組みが時間切れまで残る。go vetは、これを間違いとして知らせる。",
      },
      {
        snippet: snippets.fixCancelDefer,
        label: "すぐ下にdefer cancel()を書く",
        why: "関数を抜けるときに呼ばれ、時間を計る仕組みを片付ける。早く読み終わっても、エラーで抜けても、忘れない。",
      },
    ],
  },
} satisfies Record<string, Fix>;

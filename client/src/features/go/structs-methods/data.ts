import type { Fix } from "@/features/course/ui/FixLab";
import { withOutputs, withResults } from "../core/records";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";
import { SOURCES } from "./snippets";

const snippets = withResults(SOURCES, recorded);
export const RUNS = withOutputs(SPECS, recorded);

export const FIXES = {
  pointer: {
    title: "演習: 読んだ結果を、変数に入れてもらう",
    broken: snippets.fixPointer,
    question: "Unmarshalに、fileを書き換えてもらうには、どう直す？",
    choices: [
      {
        snippet: snippets.fixPointerStar,
        label: "xml.Unmarshal(data, *file)",
        why: "*は、ポインターが指す中身を取り出す印。fileはポインターではないので、使えない。",
      },
      {
        snippet: snippets.fixPointerNil,
        label: "var file *rss2と宣言する",
        why: "型はポインターになるが、まだ何も指していない（nil）。書き込む先が無いので、止まる。",
      },
      {
        snippet: snippets.fixPointerAnd,
        label: "xml.Unmarshal(data, &file)",
        why: "&fileは、fileの置き場所を渡す。Unmarshalは、その場所の値を書き換える。",
      },
    ],
  },
} satisfies Record<string, Fix>;

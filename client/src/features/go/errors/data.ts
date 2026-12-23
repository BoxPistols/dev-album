import type { Fix } from "@/features/course/ui/FixLab";
import { withOutputs, withResults } from "../core/records";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";
import { SOURCES } from "./snippets";

const snippets = withResults(SOURCES, recorded);
export const RUNS = withOutputs(SPECS, recorded);

export const FIXES = {
  is: {
    title: "演習: 包んだエラーの中を調べる",
    broken: snippets.fixIs,
    question: "「ファイルが無い」ことを、どうやって見分ける？",
    choices: [
      {
        snippet: snippets.fixIsType,
        label: "err.Error() == fs.ErrNotExist.Error()",
        why: "包むと、文の前に言葉が足される。文どうしを比べても、一致しない。",
      },
      {
        snippet: snippets.fixIsText,
        label: 'strings.Contains(err.Error(), "no such file")',
        why: "このPCでは動く。ただし、この文はOSが出すもので、Windowsでは違う文になる。文を手がかりにすると、環境で結果が変わる。",
      },
      {
        snippet: snippets.fixIsIs,
        label: "errors.Is(err, fs.ErrNotExist)",
        why: "包みを1枚ずつ開いて、同じエラーが入っているかを調べる。文が変わっても、見分けられる。",
      },
    ],
  },
} satisfies Record<string, Fix>;

import type { Fix } from "@/features/course/ui/FixLab";
import { withOutputs, withResults } from "../core/records";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";
import { SOURCES } from "./snippets";

const snippets = withResults(SOURCES, recorded);
export const RUNS = withOutputs(SPECS, recorded);

export const FIXES = {
  escape: {
    title: "演習: 正規表現を文字列に書く",
    broken: snippets.fixEscape,
    question: "\\sが使えないと言われた。どう直す？",
    choices: [
      {
        snippet: snippets.fixEscapeQuote,
        label: "'…'で囲む",
        why: "Goの'…'は、文字列ではなく、文字1つを表す。",
      },
      {
        snippet: snippets.fixEscapeRaw,
        label: "`…`で囲む",
        why: "書いた文字が、そのまま文字列になる。正規表現は、いつもこの形で書く。",
      },
      {
        snippet: snippets.fixEscapeDouble,
        label: '"…"の中で\\\\sと書く',
        why: "同じ正規表現になる。\\が増えるほど読みにくくなるので、`…`のほうが向いている。",
      },
    ],
  },
} satisfies Record<string, Fix>;

import type { Fix } from "@/features/course/ui/FixLab";
import { withOutputs, withResults } from "../core/records";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";
import { SOURCES } from "./snippets";

const snippets = withResults(SOURCES, recorded);
export const RUNS = withOutputs(SPECS, recorded);

export const FIXES = {
  nil: {
    title: "演習: 空のマップに書き込む",
    broken: snippets.fixNil,
    question: "varで宣言しただけのマップに、書き込めなかった。どう直す？",
    choices: [
      {
        snippet: snippets.fixNilNew,
        label: "seen := new(map[string]bool)",
        why: "newが返すのは、マップの置き場所（ポインター）。マップそのものではないので、中身を読み書きできない。",
      },
      {
        snippet: snippets.fixNilMake,
        label: "seen := make(map[string]bool)",
        why: "makeは、書き込める空のマップを作る。map[string]bool{}と書いても同じ。",
      },
      {
        snippet: snippets.fixNilSlice,
        label: "seen := []string{}",
        why: "スライスは、番号で中身を指す。題名では指せない。",
      },
    ],
  },
} satisfies Record<string, Fix>;

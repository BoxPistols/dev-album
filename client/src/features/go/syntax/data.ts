import type { Fix } from "@/features/course/ui/FixLab";
import { withOutputs, withResults } from "../core/records";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";
import { SOURCES } from "./snippets";

const snippets = withResults(SOURCES, recorded);
export const RUNS = withOutputs(SPECS, recorded);

export const FIXES = {
  type: {
    title: "演習: 数と文字をつなげる",
    broken: snippets.fixType,
    question: "Hours()が返すfloat64の数を、文字の前に付けるには、どう直す？",
    choices: [
      {
        snippet: snippets.fixTypeInt,
        label: 'int(hours) + "時間前"',
        why: "整数にしても、数のままなので、文字とは足せない。JavaScriptのように、自動で文字に変わることはない。",
      },
      {
        snippet: snippets.fixTypeString,
        label: 'string(hours) + "時間前"',
        why: "string()は、数を「3」のような文字に変える関数ではない。float64は渡せない。",
      },
      {
        snippet: snippets.fixTypeSprintf,
        label: 'fmt.Sprintf("%d時間前", int(hours))',
        why: "Sprintfは、数を文字の中へ入れて返す。%dは、整数を入れる場所の印。",
      },
    ],
  },
} satisfies Record<string, Fix>;

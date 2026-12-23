import type { Fix } from "@/features/course/ui/FixLab";
import { withOutputs, withResults } from "../core/records";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";
import { SOURCES } from "./snippets";

const snippets = withResults(SOURCES, recorded);
export const RUNS = withOutputs(SPECS, recorded);

export const FIXES = {
  infer: {
    title: "演習: 読み込む型を伝える",
    broken: snippets.fixInfer,
    question: "「Tを決められない」と言われた。どう伝える？",
    choices: [
      {
        snippet: snippets.fixInferAny,
        label: "decode[any](text)",
        why: "anyは、どんな値でも入る型。中身が何か分からないので、名前で引けない。",
      },
      {
        snippet: snippets.fixInferSlice,
        label: "decode[map[string]string](text)",
        why: "型は合っているように見えても、JSONの2は数。文字列の場所には入れられず、動かしたときにエラーになる。",
      },
      {
        snippet: snippets.fixInferType,
        label: "decode[map[string]int](text)",
        why: "Tは戻り値にしか出てこないので、呼ぶ側が書く。書いた型の値が、そのまま返ってくる。",
      },
    ],
  },
} satisfies Record<string, Fix>;

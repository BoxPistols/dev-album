import type { Fix } from "@/features/course/ui/FixLab";
import { withOutputs, withResults } from "../core/records";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";
import { SOURCES } from "./snippets";

const snippets = withResults(SOURCES, recorded);
export const RUNS = withOutputs(SPECS, recorded);

export const FIXES = {
  err: {
    title: "演習: 受け取ったエラーを使う",
    broken: snippets.fixErr,
    question: "sites.txtが無い場所で動かす。errをどうする？",
    choices: [
      {
        snippet: snippets.fixErrOne,
        label: 'file := os.Open("sites.txt")',
        why: "os.Openは2つの値を返すので、1つの変数では受け取れない。",
      },
      {
        snippet: snippets.fixErrBlank,
        label: 'file, _ := os.Open("sites.txt")',
        why: "_に入れると、値を捨てられる。動いたように見えるが、ファイルが無くても0バイトと出るだけで、理由が分からない。",
      },
      {
        snippet: snippets.fixErrCheck,
        label: "if err != nil { … return }で確かめる",
        why: "開けなかった理由を表示して、そこで終わる。Goのコードで、いちばんよく見る形になる。",
      },
    ],
  },
} satisfies Record<string, Fix>;

import type { Fix } from "@/features/course/ui/FixLab";
import { withOutputs, withResults } from "../core/records";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";
import { SOURCES } from "./snippets";

const snippets = withResults(SOURCES, recorded);
export const RUNS = withOutputs(SPECS, recorded);

export const FIXES = {
  receiver: {
    title: "演習: インターフェースの変数に入れる",
    broken: snippets.fixReceiver,
    question: "atomを、formatの変数に入れるには、どう直す？",
    choices: [
      {
        snippet: snippets.fixReceiverPointer,
        label: "変数の型を*formatにする",
        why: "*formatは、インターフェースの置き場所の型。ここで要るのは、中に入れる値のほうのポインター。",
      },
      {
        snippet: snippets.fixReceiverAnd,
        label: "&atom{…}を入れる",
        why: "title()は、*atomに付いたメソッド。&を付けてポインターを入れれば、formatの条件を満たす。この講座のコードも、この形で書く。",
      },
      {
        snippet: snippets.fixReceiverValue,
        label: "func (f atom) title()にする",
        why: "メソッドを、値のほうのatomに付けても動く。呼ぶたびに値がコピーされるので、大きい型や、書き換えるメソッドのある型では、ポインターに付ける。",
      },
    ],
  },
} satisfies Record<string, Fix>;

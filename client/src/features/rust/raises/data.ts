import { withOutputs, withResults } from "../core/records";
import type { Fix } from "@/features/course/ui/FixLab";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";
import { SOURCES } from "./snippets";

const snippets = withResults(SOURCES, recorded);
export const RUNS = withOutputs(SPECS, recorded);

export const FIXES = {
  collect: {
    title: "演習: 次の月の支払いを集める",
    broken: snippets.fixCollect,
    question: "9月の支払いを集めて、件数を出すには、どう直す？",
    choices: [
      {
        snippet: snippets.fixCollectLazy,
        label: "collect()を消す",
        why: "filterは、条件を決めるだけで、まだ1件も調べていない。len()は、collect()で集めたあとに使える。",
      },
      {
        snippet: snippets.fixCollectOwn,
        label: "paymentsの型をVec<Row>と書く",
        why: "iter()は、行を借りて1つずつ渡す。集まるのは借りた行なので、行そのものを持つVec<Row>には入らない。",
      },
      {
        snippet: snippets.fixCollectBorrow,
        label: "paymentsの型をVec<&Row>と書く",
        why: "collect()は、いろいろな入れ物に集められるので、どれに集めるかを型で決める。借りて集めるだけなので、rowsはそのまま残る。エラーにあるVec<_>と書いても動く。",
      },
    ],
  },
} satisfies Record<string, Fix>;

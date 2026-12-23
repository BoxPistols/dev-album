import { withResults } from "../core/records";
import type { Fix } from "@/features/course/ui/FixLab";
import recorded from "./recorded.json";
import { SOURCES } from "./snippets";

export const SNIPPETS = withResults(SOURCES, recorded);

/** 図で選べる、rows.push(7700);を置く場所。コードの上から順に並べる */
export const PLACEMENTS = [
  {
    label: "let firstの上",
    snippet: SNIPPETS.pushBefore,
    note: "足し終えてから借りるので、2つの借用は重ならない。",
  },
  {
    label: "println!の上",
    snippet: SNIPPETS.pushBetween,
    note: "firstをこのあと使うので、まだ借りている。同じ行で、2つの借用が重なる。",
  },
  {
    label: "println!の下",
    snippet: SNIPPETS.pushAfter,
    note: "firstを使い終えたところで借用が終わる。そのあとなら足せる。",
  },
];

export const FIXES = {
  add: {
    title: "演習: 借りた明細に、1件足す",
    broken: SNIPPETS.fixAdd,
    question: "関数addと、呼び出しの行をどう直す？",
    choices: [
      {
        snippet: SNIPPETS.fixAddArgOnly,
        label: "引数だけを&mut Vec<i64>にする",
        why: "受け取る側は「書き換える」、渡す側は「読むだけ」と書いてあり、型が合わない。両方をそろえる必要がある。",
      },
      {
        snippet: SNIPPETS.fixAddBoth,
        label: "引数を&mut Vec<i64>にして、add(&mut rows, 7700)で呼ぶ",
        why: "受け取る側と渡す側の両方が「書き換える」になった。呼び出しの行を見るだけで、rowsが変わると分かる。",
      },
      {
        snippet: SNIPPETS.fixAddMutName,
        label: "引数をmut list: &Vec<i64>にする",
        why: "listの前のmutは、変数listに別の明細を入れ直せるようにする印。借りた明細は、読むだけのまま変わらない。",
      },
    ],
  },
} satisfies Record<string, Fix>;

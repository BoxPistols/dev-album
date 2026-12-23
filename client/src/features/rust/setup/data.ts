import { withOutputs, withResults } from "../core/records";
import { stepFiles } from "../core/step-files";
import type { Fix } from "../ui/FixLab";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";
import { SOURCES } from "./snippets";

const SNIPPETS = withResults(SOURCES, recorded);
export const RUNS = withOutputs(SPECS, recorded);

export const FILES = stepFiles(
  import.meta.glob<string>("@tutorials/rust/step-04-setup/**/*.{rs,toml,csv}", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
);

export const FIXES = {
  raise: {
    title: "演習: 値上げしたあとの額も出す",
    broken: SNIPPETS.fixRaise,
    question: "990円から1290円への値上げを、どう書く？",
    choices: [
      {
        snippet: SNIPPETS.fixRaiseMut,
        label: "2行目をlet mut yen = 990;にする",
        why: "mutを付けた変数は、あとから書き換えられる。同じ変数の値が変わっていくときは、この書き方を使う。",
      },
      {
        snippet: SNIPPETS.fixRaiseLet,
        label: "4行目をlet yen = 1290;にする",
        why: "letをもう一度書くと、同じ名前の新しい変数ができる。前のyenは書き換わらず、ここから先は新しいyenが使われる。",
      },
      {
        snippet: SNIPPETS.fixRaiseConst,
        label: "2行目をconst yen: i32 = 990;にする",
        why: "Rustのconstは、コンパイルするときに値が決まる定数。mutを付けることも、書き換えることもできない。",
      },
    ],
  },
} satisfies Record<string, Fix>;

import type { Fix } from "@/features/course/ui/FixLab";
import { withOutputs, withResults } from "../core/records";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";
import { SOURCES } from "./snippets";

const snippets = withResults(SOURCES, recorded);
export const RUNS = withOutputs(SPECS, recorded);

export const FIXES = {
  deadlock: {
    title: "演習: 受け取る相手がいない",
    broken: snippets.fixDeadlock,
    question: "チャネルに送ったところで、止まってしまった。どう直す？",
    choices: [
      {
        snippet: snippets.fixDeadlockSwap,
        label: "受け取る行を、先に書く",
        why: "こんどは、送る相手がいないまま待ち続ける。1つの流れの中では、送るのと受け取るのを同時にできない。",
      },
      {
        snippet: snippets.fixDeadlockGo,
        label: "送る側を、go func() { … }()に入れる",
        why: "送る側が別に動くので、受け取る側と出会える。このページのcheckAllも、この形で書く。",
      },
      {
        snippet: snippets.fixDeadlockBuffer,
        label: "make(chan string, 1)にする",
        why: "1つまで置いておける場所を作ると、受け取る相手を待たずに進む。同時に動くわけではないので、取りに行く時間は短くならない。",
      },
    ],
  },
} satisfies Record<string, Fix>;

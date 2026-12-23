import type { Fix } from "@/features/course/ui/FixLab";
import { withOutputs, withResults } from "../core/records";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";
import { SOURCES } from "./snippets";

const snippets = withResults(SOURCES, recorded);
export const RUNS = withOutputs(SPECS, recorded);

export const FIXES = {
  lock: {
    title: "演習: 自分のロックを待ってしまう",
    broken: snippets.fixLock,
    question: "addの中でhasを呼ぶと止まる。どう直す？",
    choices: [
      {
        snippet: snippets.fixLockRead,
        label: "sync.RWMutexにして、読むほうはRLockにする",
        why: "書くロックを持っている間は、読むロックも待たされる。持っているのは自分なので、やはり終わらない。",
      },
      {
        snippet: snippets.fixLockOuter,
        label: "addではロックしない",
        why: "この1回は動く。ただし、確かめてから足すまでの間に、ほかの処理が割り込める。sitesの書き換えも守られていない。",
      },
      {
        snippet: snippets.fixLockInner,
        label: "hasの中ではロックしない",
        why: "確かめて足すまでを、1つのロックで守れる。hasには「ロックしてから呼ぶ」と書いておく。",
      },
    ],
  },
} satisfies Record<string, Fix>;

import { withOutputs, withResults } from "../core/records";
import { stepFiles } from "../core/step-files";
import type { Fix } from "../ui/FixLab";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";
import { SOURCES } from "./snippets";

const snippets = withResults(SOURCES, recorded);
export const RUNS = withOutputs(SPECS, recorded);

export const FILES = stepFiles(
  import.meta.glob<string>(
    "@tutorials/rust/step-11-recurring/**/*.{rs,toml,csv}",
    { query: "?raw", import: "default", eager: true },
  ),
  import.meta.glob<string>(
    "@tutorials/rust/step-10-totals/**/*.{rs,toml,csv}",
    { query: "?raw", import: "default", eager: true },
  ),
);

export const FIXES = {
  order: {
    title: "演習: 同じ月は1回だけ数える",
    broken: snippets.fixOrder,
    question: "10月に2回払っても1か月と数えるには、どう直す？",
    choices: [
      {
        snippet: snippets.fixOrderVec,
        label: "BTreeSetをVecに変え、pushで足す",
        why: "Vecは入れた順に全部残すので、順番が無くても動く。ただし、10月を2回数えて3か月になった。",
      },
      {
        snippet: snippets.fixOrderOrd,
        label: "Monthに#[derive(PartialEq, Eq, PartialOrd, Ord)]を付ける",
        why: "月の前後が決まったので、BTreeSetに入れられる。2回目の10月は同じ値なので増えず、古い月から並ぶ。",
      },
      {
        snippet: snippets.fixOrderEq,
        label: "Monthに#[derive(PartialEq, Eq)]を付ける",
        why: "同じ月かどうかは比べられるようになった。BTreeSetは順に並べて持つので、どちらが前かを決めるOrdも要る。",
      },
    ],
  },
} satisfies Record<string, Fix>;

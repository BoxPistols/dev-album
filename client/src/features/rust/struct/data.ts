import { withOutputs, withResults } from "../core/records";
import { stepFiles } from "../core/step-files";
import type { Fix } from "../ui/FixLab";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";
import { SOURCES } from "./snippets";

export const SNIPPETS = withResults(SOURCES, recorded);
export const RUNS = withOutputs(SPECS, recorded);

export const FILES = stepFiles(
  import.meta.glob<string>(
    "@tutorials/rust/step-06-struct/**/*.{rs,toml,csv}",
    { query: "?raw", import: "default", eager: true },
  ),
  import.meta.glob<string>("@tutorials/rust/step-05-split/**/*.{rs,toml,csv}", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
);

export const FIXES = {
  label: {
    title: "演習: 借りている行の月を表示する",
    broken: SNIPPETS.fixLabel,
    question: "Monthか、labelの受け取り方をどう直す？",
    choices: [
      {
        snippet: SNIPPETS.fixLabelClone,
        label: "Monthに#[derive(Clone)]を付ける",
        why: "Cloneだけだと、clone()と書いたところでしか複製されない。labelが、借りているrowから月を持ち出そうとすることは変わらない。",
      },
      {
        snippet: SNIPPETS.fixLabelCopy,
        label: "Monthに#[derive(Clone, Copy)]を付ける",
        why: "Copyを付けると、渡すたびに自動でコピーされる。Monthは整数2つの小さい型なので、アプリではこの形にして、数と同じように扱う。",
      },
      {
        snippet: SNIPPETS.fixLabelBorrow,
        label: "fn label(&self)にする",
        why: "借りて読むだけにする直し方。コピーすると重い、大きな型ではこの形にする。",
      },
    ],
  },
} satisfies Record<string, Fix>;

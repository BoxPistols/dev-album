import type { ReactNode } from "react";
import { Code } from "@/features/course/ui/parts";
import { BUILD } from "../wasm/runs";
import { RUNS } from "./data";

interface Check {
  title: string;
  /** コマンドがすること */
  what: ReactNode;
  run: { cmd: string; output?: string };
  /** こうなれば、チェックを付ける */
  expect: ReactNode;
  /** そうならなかったとき */
  otherwise: readonly ReactNode[];
}

/** 公開する前に、読者が自分のPCで確かめること */
export const CHECKS: readonly Check[] = [
  {
    title: "送るファイルに、自分の明細が無い",
    what: "送るファイルの名前を、すべて出します。",
    run: RUNS.files,
    expect: "同じ名前が並び、自分の明細は出ない",
    otherwise: [
      <>
        日本語の名前は、<Code>{'"\\350\\207…"'}</Code>
        のような形で出ます。自分の明細があれば、下の「自分の明細の名前が出た」のとおりに、やり直します。
      </>,
      <>
        途中でコミットしてあると、練習で作った<Code>card-b.csv</Code>と
        <Code>card-sjis.csv</Code>
        も出ます。架空の明細なので、そのまま進めます。
      </>,
      <>
        <Code>docs/pkg</Code>の名前が出なければ、
        <Code>docs/pkg/.gitignore</Code>を消して、<Code>git add .</Code>
        をもう一度打ちます。
      </>,
    ],
  },
  {
    title: "前のコミットに、自分の明細が無い",
    what: (
      <>
        前のコミットも、一緒に送られます。これまでに入れたファイルの名前を、もう消したものも含めて出します。途中で止めずに全部出すために、
        <Code>--no-pager</Code>を付けます。
      </>
    ),
    run: { cmd: "git --no-pager log --all --name-only --format=" },
    expect: "何も出ない。または、出た名前に自分の明細が無い",
    otherwise: ["自分の明細があれば、1つ目と同じように、やり直します。"],
  },
  {
    title: "自分のPCで開くと動く",
    what: (
      <>
        <Code>docs</Code>の中を、自分のPCだけで開けるようにします。
      </>
    ),
    run: { cmd: "npx serve docs" },
    expect: "表示されたURLを開くと、「30件を集計しました」と出る",
    otherwise: [
      <>
        見終わったら、<Code>Ctrl</Code>+<Code>C</Code>で止めます。
      </>,
      <>
        「準備しています」のままだったら、止めてから<Code>{BUILD}</Code>
        で作り直し、<Code>git add .</Code>をもう一度打ちます。
      </>,
    ],
  },
];

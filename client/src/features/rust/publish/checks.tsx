import type { ReactNode } from "react";
import { Code } from "../ui/parts";

interface Check {
  title: string;
  cmd: string;
  /** こうなれば、チェックを付ける */
  expect: ReactNode;
  /** そうならなかったとき */
  otherwise: ReactNode;
}

/** 公開する前に、読者が自分のPCで確かめること */
export const CHECKS: readonly Check[] = [
  {
    title: "自分の明細が、送るファイルに入っていない",
    cmd: 'git ls-files ":(icase)*.csv"',
    expect: (
      <>
        <Code>docs/sample.csv</Code>と<Code>sample.csv</Code>の2つだけが出る
      </>
    ),
    otherwise: (
      <>
        ほかのCSVが出たら、<Code>git rm --cached</Code>
        のあとにファイル名を書いて外します。
      </>
    ),
  },
  {
    title: "ブラウザで動く形のRustが入っている",
    cmd: "git ls-files docs/pkg",
    expect: (
      <>
        <Code>docs/pkg/meisai_bg.wasm</Code>が出る
      </>
    ),
    otherwise: (
      <>
        出なければ、<Code>docs/pkg/.gitignore</Code>を消して、
        <Code>git add .</Code>をもう一度打ちます。
      </>
    ),
  },
  {
    title: "自分のPCで開くと動く",
    cmd: "npx serve docs",
    expect: "表示されたURLを開くと、「30件を集計しました」と出る",
    otherwise: (
      <>
        「準備しています」のままなら、<Code>wasm-pack build</Code>
        からやり直します。見終わったら、<Code>Ctrl</Code>+<Code>C</Code>
        で止めます。
      </>
    ),
  },
];

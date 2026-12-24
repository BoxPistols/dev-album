import type { Answers } from "./scaffold";

/** 答えと、開いているファイルを見て、達成を決める */
export interface SetupView {
  answers: Answers;
  open: string;
}

export interface SetupMission {
  id: string;
  text: string;
  note: string;
  done: (view: SetupView) => boolean;
}

export const SETUP_MISSIONS: readonly SetupMission[] = [
  {
    id: "layout",
    text: "すべてのページを包む枠のファイルを、名前から見当を付けて開く",
    note: "`app/layout.tsx`でした。`<html>`と`<body>`は、このファイルに書きます。",
    done: ({ open }) => /(^|\/)app\/layout\./.test(open),
  },
  {
    id: "src",
    text: "「src/の中に入れる」をYesにして、`page.tsx`がどこへ移るかを見る",
    note: "`app/`だけが`src/`の中へ移りました。`public/`と設定のファイルは、外側に残ります。",
    done: ({ answers, open }) => answers.src === "yes" && open.startsWith("src/app/page."),
  },
  {
    id: "css",
    text: "「Tailwind CSSを使う」をNoにして、代わりに増えるCSSのファイルを開く",
    note: "`page.module.css`です。このファイルに書いたクラスは、読み込んだ部品だけに効きます。",
    done: ({ answers, open }) => answers.tailwind === "no" && open.endsWith("page.module.css"),
  },
  {
    id: "js",
    text: "「TypeScriptで書く」をNoにして、`tsconfig.json`の代わりにできるファイルを開く",
    note: "`jsconfig.json`です。画面のファイルの拡張子も、`.tsx`から`.js`に変わりました。",
    done: ({ answers, open }) => answers.typescript === "no" && open === "jsconfig.json",
  },
];

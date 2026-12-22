import type { SnippetId } from "./snippets";

export interface FixChoice {
  snippet: SnippetId;
  label: string;
  /** 結果を見たあとに出す説明 */
  why: string;
}

export interface Fix {
  title: string;
  /** エラーになる元のコード */
  broken: SnippetId;
  question: string;
  choices: FixChoice[];
}

export const FIXES = {
  move: {
    title: "演習1: 店名を2か所で使う",
    broken: "fixMove",
    question: "3行目をどう直す？",
    choices: [
      {
        snippet: "fixMoveMut",
        label: "let mut saved = shop;",
        why: "mutは、savedをあとから変更できるようにする印。持ち主がshopから移ることは変わらない。",
      },
      {
        snippet: "fixMoveBorrow",
        label: "let saved = &shop;",
        why: "savedは借りるだけなので、shopは持ち主のまま使える。読むだけなら、この形がコピーを作らずに済む。",
      },
      {
        snippet: "fixMoveClone",
        label: "let saved = shop.clone();",
        why: "文字列がもう1つ作られ、両方が持ち主になる。それぞれを別々に変更したり、別の場所へ渡したりするときに使う。",
      },
    ],
  },
  call: {
    title: "演習2: 合計を出したあとで件数も出す",
    broken: "fixCall",
    question: "関数totalと、呼び出しの行をどう直す？",
    choices: [
      {
        snippet: "fixCallArgOnly",
        label: "呼び出しだけをtotal(&rows)にする",
        why: "渡す側は「貸す」、受け取る側は「もらう」と書いてあり、型が合わない。両方をそろえる必要がある。",
      },
      {
        snippet: "fixCallBorrow",
        label: "引数を&[i64]にして、total(&rows)で呼ぶ",
        why: "合計を出すには読めれば足りる。借りる形にすると、呼び出したあともrowsを使える。",
      },
      {
        snippet: "fixCallClone",
        label: "total(rows.clone())で呼ぶ",
        why: "動くが、合計を出すためだけに明細を丸ごと複製している。行が増えるほど、メモリと時間が余分にかかる。",
      },
    ],
  },
} as const satisfies Record<string, Fix>;

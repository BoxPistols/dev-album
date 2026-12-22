import type { SnippetId } from "./snippets";

/** 変数がいまどうなっているか */
export type VarState = "owner" | "borrow" | "moved" | "value" | "dropped";

export interface SceneVar {
  name: string;
  state: VarState;
  /** ownerとborrowが指すヒープの値の番号 */
  heap?: number;
  /** 変数がそのまま持つ値（整数など） */
  value?: string;
}

export interface SceneStep {
  /** いま実行した行（1始まり） */
  line: number;
  note: string;
  vars: SceneVar[];
  heap: { text: string; freed?: boolean }[];
}

export interface Scene {
  snippet: SnippetId;
  title: string;
  steps: SceneStep[];
}

const SHOP = { text: "喫茶" };
const FREED = { text: "喫茶", freed: true };

export const SCENES = {
  scope: {
    snippet: "scope",
    title: "持ち主がいなくなると片付く",
    steps: [
      {
        line: 3,
        note: "文字列「喫茶」がヒープに作られ、shopが持ち主になる。",
        vars: [{ name: "shop", state: "owner", heap: 0 }],
        heap: [SHOP],
      },
      {
        line: 4,
        note: "表示するだけなので、持ち主はshopのまま。",
        vars: [{ name: "shop", state: "owner", heap: 0 }],
        heap: [SHOP],
      },
      {
        line: 5,
        note: "ブロックが終わり、shopの範囲も終わる。持ち主がいなくなった値は、ここで片付く。",
        vars: [{ name: "shop", state: "dropped" }],
        heap: [FREED],
      },
      {
        line: 6,
        note: "メモリを片付けるコードは書いていない。片付ける場所は、コンパイルの時点で決まっている。",
        vars: [],
        heap: [],
      },
    ],
  },
  move: {
    snippet: "move",
    title: "代入すると持ち主が移る",
    steps: [
      {
        line: 2,
        note: "shopが「喫茶」の持ち主になる。",
        vars: [{ name: "shop", state: "owner", heap: 0 }],
        heap: [SHOP],
      },
      {
        line: 3,
        note: "持ち主がsavedに移る。文字列は1つのままで、shopはもう使えない。",
        vars: [
          { name: "shop", state: "moved" },
          { name: "saved", state: "owner", heap: 0 },
        ],
        heap: [SHOP],
      },
      {
        line: 4,
        note: "いまの持ち主のsavedから読む。",
        vars: [
          { name: "shop", state: "moved" },
          { name: "saved", state: "owner", heap: 0 },
        ],
        heap: [SHOP],
      },
      {
        line: 5,
        note: "savedの範囲が終わり、値が片付く。持ち主は1つなので、片付けも1回で済む。",
        vars: [
          { name: "shop", state: "moved" },
          { name: "saved", state: "dropped" },
        ],
        heap: [FREED],
      },
    ],
  },
  copy: {
    snippet: "copy",
    title: "整数は値がコピーされる",
    steps: [
      {
        line: 2,
        note: "整数は大きさが決まっているので、変数がそのまま値を持つ。",
        vars: [{ name: "yen", state: "value", value: "990" }],
        heap: [],
      },
      {
        line: 3,
        note: "値がコピーされる。yenもsavedも、自分の990を持つ。",
        vars: [
          { name: "yen", state: "value", value: "990" },
          { name: "saved", state: "value", value: "990" },
        ],
        heap: [],
      },
      {
        line: 4,
        note: "移動していないので、両方とも使える。",
        vars: [
          { name: "yen", state: "value", value: "990" },
          { name: "saved", state: "value", value: "990" },
        ],
        heap: [],
      },
    ],
  },
  clone: {
    snippet: "clone",
    title: "cloneは文字列をもう1つ作る",
    steps: [
      {
        line: 2,
        note: "shopが「喫茶」の持ち主になる。",
        vars: [{ name: "shop", state: "owner", heap: 0 }],
        heap: [SHOP],
      },
      {
        line: 3,
        note: "ヒープに同じ中身の文字列がもう1つ作られ、savedはそちらの持ち主になる。",
        vars: [
          { name: "shop", state: "owner", heap: 0 },
          { name: "saved", state: "owner", heap: 1 },
        ],
        heap: [SHOP, SHOP],
      },
      {
        line: 4,
        note: "別々の値を持っているので、両方とも使える。その分メモリは2つ分になる。",
        vars: [
          { name: "shop", state: "owner", heap: 0 },
          { name: "saved", state: "owner", heap: 1 },
        ],
        heap: [SHOP, SHOP],
      },
    ],
  },
  callMove: {
    snippet: "callMove",
    title: "関数に渡しても持ち主が移る",
    steps: [
      {
        line: 6,
        note: "mainのshopが「喫茶」の持ち主になる。",
        vars: [{ name: "shop", state: "owner", heap: 0 }],
        heap: [SHOP],
      },
      {
        line: 7,
        note: "showに渡すと、持ち主が引数のnameに移る。",
        vars: [
          { name: "shop", state: "moved" },
          { name: "name", state: "owner", heap: 0 },
        ],
        heap: [SHOP],
      },
      {
        line: 3,
        note: "showが終わり、持ち主のnameと一緒に値が片付く。",
        vars: [
          { name: "shop", state: "moved" },
          { name: "name", state: "dropped" },
        ],
        heap: [FREED],
      },
      {
        line: 8,
        note: "mainに戻っても、shopはもう使えない。",
        vars: [{ name: "shop", state: "moved" }],
        heap: [],
      },
    ],
  },
  callBorrow: {
    snippet: "callBorrow",
    title: "借りるだけなら持ち主は変わらない",
    steps: [
      {
        line: 6,
        note: "mainのshopが「喫茶」の持ち主になる。",
        vars: [{ name: "shop", state: "owner", heap: 0 }],
        heap: [SHOP],
      },
      {
        line: 7,
        note: "&を付けて渡すと、nameは値を借りる。持ち主はshopのまま。",
        vars: [
          { name: "shop", state: "owner", heap: 0 },
          { name: "name", state: "borrow", heap: 0 },
        ],
        heap: [SHOP],
      },
      {
        line: 3,
        note: "showが終わる。nameは借りていただけなので、値は片付かない。",
        vars: [
          { name: "shop", state: "owner", heap: 0 },
          { name: "name", state: "dropped" },
        ],
        heap: [SHOP],
      },
      {
        line: 8,
        note: "shopは持ち主のままなので、続けて使える。",
        vars: [{ name: "shop", state: "owner", heap: 0 }],
        heap: [SHOP],
      },
    ],
  },
} as const satisfies Record<string, Scene>;

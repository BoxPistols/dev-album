import type { Scene } from "../ui/OwnershipStepper";
import { SOURCES } from "./snippets";

const ROWS = { text: "[990, 7700]" };

export const SCENES = {
  read: {
    source: SOURCES.read,
    title: "読むために、2か所へ貸す",
    steps: [
      {
        line: 2,
        note: "rowsが、2件の金額の持ち主になる。",
        vars: [{ name: "rows", state: "owner", heap: 0 }],
        heap: [ROWS],
      },
      {
        line: 3,
        note: "countが、読むために借りる。持ち主はrowsのまま。",
        vars: [
          { name: "rows", state: "owner", heap: 0 },
          { name: "count", state: "borrow", heap: 0 },
        ],
        heap: [ROWS],
      },
      {
        line: 4,
        note: "listも、同じ値を借りる。読むだけなら、いくつ貸しても中身は変わらない。",
        vars: [
          { name: "rows", state: "owner", heap: 0 },
          { name: "count", state: "borrow", heap: 0 },
          { name: "list", state: "borrow", heap: 0 },
        ],
        heap: [ROWS],
      },
      {
        line: 5,
        note: "countからは件数を、listからは中身を読む。値は1つのままで、複製していない。",
        vars: [
          { name: "rows", state: "owner", heap: 0 },
          { name: "count", state: "borrow", heap: 0 },
          { name: "list", state: "borrow", heap: 0 },
        ],
        heap: [ROWS],
      },
    ],
  },
  write: {
    source: SOURCES.write,
    title: "書き換えるために、1か所へ貸す",
    steps: [
      {
        line: 6,
        note: "rowsが、1件の金額の持ち主になる。",
        vars: [{ name: "rows", state: "owner", heap: 0 }],
        heap: [{ text: "[990]" }],
      },
      {
        line: 7,
        note: "&mutを付けて渡すと、listは書き換えるために借りる。持ち主はrowsのまま。",
        vars: [
          { name: "rows", state: "owner", heap: 0 },
          { name: "list", state: "borrowMut", heap: 0 },
        ],
        heap: [{ text: "[990]" }],
      },
      {
        line: 2,
        note: "listを通して、7700を足す。変わるのは、rowsが持っている値そのもの。",
        vars: [
          { name: "rows", state: "owner", heap: 0 },
          { name: "list", state: "borrowMut", heap: 0 },
        ],
        heap: [{ text: "[990, 7700]" }],
      },
      {
        line: 3,
        note: "addが終わり、listの範囲も終わる。足した値は残る。",
        vars: [
          { name: "rows", state: "owner", heap: 0 },
          { name: "list", state: "dropped" },
        ],
        heap: [{ text: "[990, 7700]" }],
      },
      {
        line: 8,
        note: "rowsは持ち主のままなので、足したあとの2件を読める。",
        vars: [{ name: "rows", state: "owner", heap: 0 }],
        heap: [{ text: "[990, 7700]" }],
      },
    ],
  },
} satisfies Record<string, Scene>;

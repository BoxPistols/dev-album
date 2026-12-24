import {
  CARDS,
  isComplete,
  type CardId,
  type Names,
  type Places,
  type Sorting,
} from "../card-sort/cards";

export type TreeId = "staff" | "guest" | "own";

export interface Tree {
  names: Names;
  places: Places;
}

/** 担当の部署で分けた木。中身は同じで、名前と置き場所が違う */
const STAFF: Tree = {
  names: ["総務", "施設", "広報"],
  places: {
    hours: 0,
    price: 0,
    pass: 0,
    parking: 1,
    stroller: 1,
    map: 1,
    feeding: 2,
    blog: 2,
  },
};

/** 来る人の時間の流れで分けた木 */
const GUEST: Tree = {
  names: ["来る前に", "園に着いたら", "もっと知る"],
  places: {
    hours: 0,
    price: 0,
    pass: 0,
    parking: 0,
    stroller: 1,
    map: 1,
    feeding: 1,
    blog: 2,
  },
};

export const TREES: readonly { label: string; value: TreeId }[] = [
  { label: "部署の名前", value: "staff" },
  { label: "来る人の言葉", value: "guest" },
  { label: "自分が分けた箱", value: "own" },
];

/** 使える木を返す。自分の木は、カードを全部分けてから使える */
export function treeOf(id: TreeId, sorting: Sorting): Tree | null {
  if (id === "staff") return STAFF;
  if (id === "guest") return GUEST;
  return isComplete(sorting.places) &&
    sorting.names.every((name) => name.trim() !== "")
    ? sorting
    : null;
}

export const TASKS: readonly { text: string; goal: CardId }[] = [
  { text: "4歳の子どもの料金を知りたい", goal: "price" },
  { text: "ベビーカーを借りられるか知りたい", goal: "stroller" },
  { text: "ペンギンがえさを食べる時間を見たい", goal: "feeding" },
];

export const itemsIn = (tree: Tree, box: number) =>
  CARDS.filter(({ id }) => tree.places[id] === box);

export interface Run {
  /** 終えた課題ごとの、開いた箱の数 */
  finished: readonly number[];
  /** いまの課題で開いた箱の数 */
  opened: number;
  box: number | null;
  /** 直前に選んだ、目的と違う項目 */
  wrong: CardId | null;
}

export const NEW_RUN: Run = { finished: [], opened: 0, box: null, wrong: null };

export function openBox(run: Run, box: number): Run {
  if (box === run.box) return run;
  return { ...run, box, opened: run.opened + 1, wrong: null };
}

export function pickItem(run: Run, id: CardId): Run {
  if (id !== TASKS[run.finished.length].goal) return { ...run, wrong: id };
  return { ...NEW_RUN, finished: [...run.finished, run.opened] };
}

export const isFinished = (run: Run) => run.finished.length === TASKS.length;

/** 開いた箱の合計と、1つ目の箱で着けた課題の数 */
export const summarize = ({ finished }: Run) => ({
  boxes: finished.reduce((sum, n) => sum + n, 0),
  direct: finished.filter((n) => n === 1).length,
});

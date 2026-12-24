/** 体験教室のページの部品。高さは、幅390pxの画面でのpx（作例） */
export const BLOCKS = [
  { id: "header", label: "ロゴとメニュー", height: 56 },
  { id: "photo", label: "写真", height: 240 },
  { id: "intro", label: "教室の紹介文", height: 220 },
  { id: "reviews", label: "参加した人の声", height: 180 },
  { id: "name", label: "教室の名前と料金", height: 96 },
  { id: "slots", label: "空いている日", height: 160 },
  { id: "map", label: "場所の地図", height: 180 },
  { id: "button", label: "「予約する」ボタン", height: 64 },
] as const;

export type BlockId = (typeof BLOCKS)[number]["id"];

export interface Placed {
  id: BlockId;
  shown: boolean;
}

export const START: readonly Placed[] = BLOCKS.map(({ id }) => ({
  id,
  shown: true,
}));

export function blockOf(id: BlockId) {
  const block = BLOCKS.find((b) => b.id === id);
  if (!block) throw new Error(`部品が無い: ${id}`);
  return block;
}

/** 1つ上か下と入れ替える。端なら変えない */
export function moveBlock(
  placed: readonly Placed[],
  index: number,
  by: -1 | 1,
): readonly Placed[] {
  const to = index + by;
  if (to < 0 || to >= placed.length) return placed;
  const next = [...placed];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

export interface Row {
  id: BlockId;
  top: number;
  height: number;
  /** 下の端まで、最初の画面に入っているか */
  inView: boolean;
}

/** 上から順に積んだときの、位置と、最初の画面に入るか */
export function layout(placed: readonly Placed[], screen: number) {
  let top = 0;
  const rows: Row[] = [];
  for (const { id, shown } of placed) {
    if (!shown) continue;
    const { height } = blockOf(id);
    rows.push({ id, top, height, inView: top + height <= screen });
    top += height;
  }
  const button = rows.find(({ id }) => id === "button");
  return {
    rows,
    total: top,
    /** ボタン全体が見えるまでに、スクロールする長さ。ボタンが無ければnull */
    scroll: button ? Math.max(0, button.top + button.height - screen) : null,
  };
}

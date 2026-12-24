/** 直書きの色を持つ部品。writtenは、コードに書いてある形のまま */
export interface Part {
  id: string;
  label: string;
  written: string;
  /** その書き方が表す色 */
  hex: string;
  /** ブランドの色として塗っているか。falseは、たまたま同じ色 */
  brand: boolean;
}

export const OLD = "#2563EB";

export const PARTS: readonly Part[] = [
  { id: "button", label: "予約ボタン", written: OLD, hex: OLD, brand: true },
  { id: "link", label: "リンク", written: OLD, hex: OLD, brand: true },
  {
    id: "tab",
    label: "タブの印",
    written: "rgb(37, 99, 235)",
    hex: OLD,
    brand: true,
  },
  {
    id: "badge",
    label: "残り席の札",
    written: "#2664EB",
    hex: "#2664EB",
    brand: true,
  },
  {
    id: "chart",
    label: "グラフの「水曜」",
    written: OLD,
    hex: OLD,
    brand: false,
  },
];

export const NEW_COLORS = [
  { label: "緑", value: "#047857" },
  { label: "紫", value: "#7C3AED" },
  { label: "赤茶", value: "#B45309" },
] as const;

export type Way = "direct" | "token";

export interface Paint {
  /** 部品ごとの、いまの色 */
  colors: Readonly<Record<string, string>>;
  /** 人が行った操作の回数 */
  operations: number;
}

export const START: Paint = {
  colors: Object.fromEntries(PARTS.map(({ id, hex }) => [id, hex])),
  operations: 0,
};

/** #2563EBと書いてある所を、全部置き換える。書き方が違うものは見つからない */
export function replaceAll(paint: Paint, next: string): Paint {
  return {
    colors: Object.fromEntries(
      PARTS.map(({ id, written }) => [
        id,
        written === OLD ? next : paint.colors[id],
      ]),
    ),
    operations: paint.operations + 1,
  };
}

/** 一括の置き換えでは、あるべき色にならない部品 */
export const needsHand = ({ written, brand }: Part) =>
  written !== OLD || !brand;

/** 1か所だけを、あるべき色に直す */
export function fixOne(paint: Paint, id: string, next: string): Paint {
  return {
    colors: { ...paint.colors, [id]: goal(id, next) },
    operations: paint.operations + 1,
  };
}

/** 用途名の値を変える。グラフは別の用途名を指すので変わらない */
export function changeToken(next: string): Paint {
  return {
    colors: Object.fromEntries(PARTS.map(({ id }) => [id, goal(id, next)])),
    operations: 1,
  };
}

/** 変更が終わったときの、あるべき色 */
function goal(id: string, next: string): string {
  const part = PARTS.find((p) => p.id === id);
  if (!part) throw new Error(`部品が無い: ${id}`);
  return part.brand ? next : part.hex;
}

export type PartState = "waiting" | "right" | "left" | "spilled";

/** 部品がいま、あるべき色になっているか */
export function stateOf(paint: Paint, part: Part, next: string): PartState {
  if (paint.operations === 0) return "waiting";
  if (paint.colors[part.id] === goal(part.id, next)) return "right";
  return part.brand ? "left" : "spilled";
}

export const allRight = (paint: Paint, next: string) =>
  PARTS.every((part) => stateOf(paint, part, next) === "right");

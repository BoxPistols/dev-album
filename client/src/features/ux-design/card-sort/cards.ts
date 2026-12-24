/** 動物園のサイトの、8つのページ */
export const CARDS = [
  { id: "hours", label: "開園時間とお休み" },
  { id: "price", label: "入園料" },
  { id: "parking", label: "駐車場" },
  { id: "stroller", label: "ベビーカーの貸し出し" },
  { id: "feeding", label: "今日のえさやり" },
  { id: "map", label: "園内の地図" },
  { id: "pass", label: "年間パスポート" },
  { id: "blog", label: "飼育員の日記" },
] as const;

export type CardId = (typeof CARDS)[number]["id"];
/** 箱の番号 */
export type BoxIndex = 0 | 1 | 2;
export const BOX_INDEXES: readonly BoxIndex[] = [0, 1, 2];

export type Names = readonly [string, string, string];
export type Places = Readonly<Partial<Record<CardId, BoxIndex>>>;

export interface Sorting {
  names: Names;
  places: Places;
}

export const START: Sorting = {
  names: ["来る前に", "園に着いたら", "もっと知る"],
  places: {},
};

export const renameBox = (names: Names, box: BoxIndex, name: string): Names => [
  box === 0 ? name : names[0],
  box === 1 ? name : names[1],
  box === 2 ? name : names[2],
];

/** 作例の5人が、それぞれの箱に入れた人数 */
export const OTHERS: Record<CardId, readonly [number, number, number]> = {
  hours: [5, 0, 0],
  price: [5, 0, 0],
  parking: [4, 1, 0],
  stroller: [2, 3, 0],
  feeding: [1, 4, 0],
  map: [2, 3, 0],
  pass: [2, 1, 2],
  blog: [0, 0, 5],
};

/** 5人のうち、いちばん多い箱に入れた人数。3人以下なら、行き先が割れている */
export const agreement = (id: CardId) => Math.max(...OTHERS[id]);
export const isSplit = (id: CardId) => agreement(id) <= 3;

export const isComplete = (places: Places) =>
  CARDS.every(({ id }) => places[id] !== undefined);

/** まだ箱に入れていない、最初のカード */
export const nextCard = (places: Places): CardId | null =>
  CARDS.find(({ id }) => places[id] === undefined)?.id ?? null;

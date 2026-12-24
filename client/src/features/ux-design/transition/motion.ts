/** 見本の画面の大きさ（px）。スマートアニメートの計算にも使う */
export const STAGE = { width: 220, height: 300 } as const;
/** 一覧の写真と、詳細の写真の位置（px） */
export const THUMB = { left: 12, top: 56, width: 56, height: 56 } as const;
export const HERO = { left: 0, top: 0, width: 220, height: 132 } as const;

/** noteは、時間の下に出す補足。動きのある種類は、Figmaでの名前を書く */
export const KINDS = [
  { value: "instant", label: "即時", note: "動きを付けずに切り替わる" },
  { value: "dissolve", label: "ディゾルブ", note: "Figmaでは: Dissolve" },
  { value: "moveIn", label: "ムーブイン", note: "Figmaでは: Move In" },
  { value: "push", label: "プッシュ", note: "Figmaでは: Push" },
  {
    value: "smart",
    label: "スマートアニメート",
    note: "Figmaでは: Smart Animate",
  },
] as const;
export type Kind = (typeof KINDS)[number]["value"];

export const EASINGS = [
  { value: "linear", label: "一定の速さ" },
  { value: "ease-out", label: "速く始まり、ゆっくり止まる" },
  { value: "ease-in", label: "ゆっくり始まり、速く終わる" },
] as const;
export type EasingName = (typeof EASINGS)[number]["value"];

interface Frame {
  transform?: string;
  opacity?: number;
}
/** 動きの始まりと終わり。nullは、その層を動かさない */
export type Frames = readonly [Frame, Frame] | null;

export interface Motion {
  list: Frames;
  detail: Frames;
  /** 詳細の写真だけの動き */
  photo: Frames;
}

const slide = (from: string, to: string): Frames => [
  { transform: `translateX(${from})` },
  { transform: `translateX(${to})` },
];
const fade = (from: number, to: number): Frames => [
  { opacity: from },
  { opacity: to },
];

/** 詳細の写真を、一覧の写真の場所と大きさに重ねる変形 */
const OVER_THUMB = `translate(${THUMB.left - HERO.left}px, ${THUMB.top - HERO.top}px) scale(${THUMB.width / HERO.width}, ${THUMB.height / HERO.height})`;

const FORWARD: Record<Kind, Motion> = {
  instant: { list: null, detail: null, photo: null },
  dissolve: { list: null, detail: fade(0, 1), photo: null },
  moveIn: { list: null, detail: slide("100%", "0"), photo: null },
  push: {
    list: slide("0", "-100%"),
    detail: slide("100%", "0"),
    photo: null,
  },
  smart: {
    list: null,
    detail: fade(0, 1),
    photo: [{ transform: OVER_THUMB }, { transform: "none" }],
  },
};

const reverse = (frames: Frames): Frames => frames && [frames[1], frames[0]];

/** 遷移の動き。戻るときは、進むときの逆をたどる */
export function motionOf(kind: Kind, forward: boolean): Motion {
  if (forward) return FORWARD[kind];
  const { list, detail, photo } = FORWARD[kind];
  return {
    list: reverse(list),
    detail: reverse(detail),
    photo: reverse(photo),
  };
}

/** 20往復するあいだに、動きを待つ秒数 */
export const waitingSeconds = (kind: Kind, duration: number) =>
  kind === "instant" ? 0 : (duration * 2 * 20) / 1000;

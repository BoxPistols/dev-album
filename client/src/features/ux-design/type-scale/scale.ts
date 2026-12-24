/** 本文から数えた段。1段ごとに、倍率を1回掛ける */
export const STEPS = [
  { id: "title", label: "大見出し", power: 3 },
  { id: "heading", label: "見出し", power: 2 },
  { id: "subheading", label: "小見出し", power: 1 },
  { id: "body", label: "本文", power: 0 },
  { id: "caption", label: "注記", power: -1 },
] as const;

export type StepId = (typeof STEPS)[number]["id"];

export const RATIOS = [1.067, 1.125, 1.2, 1.25, 1.333, 1.5] as const;

/** スマホで、左右の余白を除いた幅（px） */
export const PHONE_WIDTH = 320;
/** 隣の段との差が分かりにくくなる境目（px）。この教材の目安 */
export const SUBTLE = 2;

/** 段ごとの大きさ（px） */
export function sizesOf(base: number, ratio: number): Record<StepId, number> {
  const size = (power: number) => base * ratio ** power;
  return {
    title: size(3),
    heading: size(2),
    subheading: size(1),
    body: size(0),
    caption: size(-1),
  };
}

export function readScale(base: number, ratio: number) {
  const sizes = sizesOf(base, ratio);
  return {
    sizes,
    /** 大見出しは、本文の何倍か */
    titleRatio: ratio ** 3,
    /** 大見出しが、スマホの1行に何文字入るか */
    titleChars: Math.floor(PHONE_WIDTH / sizes.title + 1e-9),
    /** 本文と小見出しの差（px） */
    firstGap: sizes.subheading - sizes.body,
  };
}

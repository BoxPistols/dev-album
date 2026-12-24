import { contrast, rgbOf } from "../core/color";

export interface Switches {
  space: boolean;
  size: boolean;
  color: boolean;
}

export const ALL_OFF: Switches = { space: false, size: false, color: false };

export const PAPER = "#FFFFFF";

/**
 * 3つの入り切りから決まる、カードの見た目。
 * どの組でも、文字は通常の文字のAA（4.5:1以上）を満たす。変えるのは、目立つ順番だけ
 */
export function styleOf({ space, size, color }: Switches) {
  return {
    /** 組の中と、組と組の間（px） */
    inner: space ? 4 : 10,
    outer: space ? 24 : 10,
    /** 題と、ほかの文字の大きさ（px） */
    title: size ? 24 : 15,
    body: size ? 14 : 15,
    /** 題と、ほかの文字と、ボタンの背景の色 */
    titleInk: color ? "#18181B" : "#6B7280",
    ink: color ? "#52525B" : "#6B7280",
    action: color ? "#0F766E" : "#6B7280",
  };
}

/** カードの見た目を、数値で言い直す */
export function measure(switches: Switches) {
  const { inner, outer, title, body, titleInk, ink, action } =
    styleOf(switches);
  return {
    space: outer / inner,
    size: title / body,
    title: contrast(rgbOf(titleInk), rgbOf(PAPER)),
    text: contrast(rgbOf(ink), rgbOf(PAPER)),
    button: contrast(rgbOf(PAPER), rgbOf(action)),
  };
}

import type { ReactLabState, SentRequest } from "../types";

/** 最後の移動で、画面を読み込み直したかどうか */
export function moveText({ visits, outside }: ReactLabState): string {
  if (outside) return `${outside}は外のサイトなので、この枠では開きません`;
  const last = visits.at(-1);
  if (!last) return "リンクを押すと、画面をどう切り替えたかがここに出ます";
  const how = {
    link: "読み込み直さずに、画面の一部だけを切り替えました",
    back: "履歴をたどって、画面を切り替えました",
    document: "画面全体を読み込み直しました",
  }[last.via];
  return `${last.url}: ${how}`;
}

export function statusText({ status, ms }: SentRequest): string {
  if (status === undefined) return "返事を待っています";
  if (status === "offline") return "届きませんでした";
  return `${status}（${ms / 1000}秒）`;
}

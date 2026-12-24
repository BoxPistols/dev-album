import type { LabState, LogEntry } from "../core/types";
import { lastRequest } from "./judge";

/** 届いたHTMLと、サーバーの記録の時刻を読む、短い問い合わせ */

/** ページを開いたとき、最初に届いたHTML（JavaScriptが動く前の画面） */
export const firstHtml = ({ delivered }: LabState): string => delivered.html.map(({ text }) => text).join("");

/** 直近のリクエストの中で、APIに出かけて戻ってきた問い合わせ。始まった順 */
export const finishedFetches = (state: LabState): Required<Pick<LogEntry, "at" | "ms">>[] =>
  lastRequest(state)
    .flatMap(({ kind, at, ms, cache }) => (kind === "fetch" && ms !== undefined && cache !== "hit" && cache !== "dedupe" ? [{ at, ms }] : []))
    .sort((a, b) => a.at - b.at);

/** どの問い合わせも、前の返事を受け取ってから始まっているか。2つ以上あるときだけtrue */
export const oneByOne = (fetches: readonly { at: number; ms: number }[]): boolean =>
  fetches.length > 1 && fetches.slice(1).every(({ at }, i) => at >= fetches[i].at + fetches[i].ms * (1 - LATE));

/** 最初の返事が届く前に、すべての問い合わせが始まっているか。2つ以上あるときだけtrue */
export const sideBySide = (fetches: readonly { at: number; ms: number }[]): boolean =>
  fetches.length > 1 && fetches.every(({ at }) => at < Math.min(...fetches.map((entry) => entry.at + entry.ms)));

/**
 * 始まった時刻は、記録の行が画面に届いたときに付く。画面が忙しいと、前の行だけ遅れて付き、
 * 次の行と重なって見える。並べたときは差がほぼ0なので、返事までの時間の2割までの遅れを許す
 */
const LATE = 0.2;

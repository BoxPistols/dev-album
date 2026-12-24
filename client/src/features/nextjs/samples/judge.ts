import { textInHtml } from "../core/html-text";
import type { FilePlace, LabState, LogEntry, Visit } from "../core/types";

/** ミッションの判定でよく使う、短い問い合わせ */

/** そのURLを開けたか（200で表示されたか）。viaで、画面の中の移動だけに絞れる */
export const opened = (state: LabState, url: string, via?: Visit["via"]): boolean =>
  state.visits.some((visit) => visit.url === url && visit.status < 400 && (!via || visit.via === via));

/** いまの画面に、その文字がすべて出ているか */
export const said = (state: LabState, ...texts: string[]): boolean => texts.every((text) => state.text.includes(text));

/** HTMLに書いてある文字を、続けて読める形にする。途中を`<strong>`などで囲んでも読めるように、空白は外す */
export const wordsIn = (html: string): string => textInHtml(html).replace(/\s/g, "");

/** 直すまで動かない間違いか、既定のエラーの画面が出ているか。keyの付け忘れなどの注意は数えない */
export const broken = (state: LabState): boolean =>
  state.problems.some(({ warning }) => !warning) || said(state, "This page couldn’t load");

/** そのファイルが、その側で動いているか。組み立てられないコードの間は、前のコードの画面が残っているので、数えない */
export const runsOn = ({ places, problems }: LabState, file: string, side: FilePlace): boolean =>
  places[file] === side && !problems.some(({ phase, warning }) => phase === "build" && !warning);

/** あとから届いた、隠れている中身の始まり。表の行やSVGは、`<div>`の代わりに`<table>`などで包んで届く。番号は16進数 */
const HIDDEN = '<(?:div hidden|table hidden(?:><(?:tbody|tr|colgroup))?|(?:svg|math) aria-hidden="true" style="display:none") id="S:[\\da-f]+"';

/** 最初に届いたHTMLのうち、すぐ見える分。待っている`Suspense`の中身は、途中まででも後ろに付いて届くが、隠れている */
export const firstShown = ({ delivered }: LabState): string =>
  (delivered.html[0]?.text ?? "").replace(new RegExp(`${HIDDEN}[\\s\\S]*`), "").replace(/<!-- -->/g, "");

/** そのうち、待っている`Suspense`の外にある分。`fallback`に書いた物は含まない */
export const firstOutside = (state: LabState): string => firstShown(state).replace(/<!--\$\?-->[\s\S]*?<!--\/\$-->/g, "");

/**
 * 文字が、届いたHTMLの何番目の区切りで画面に入ったか。入っていなければInfinity。
 * あとから届く中身は`<div hidden id="S:番号">`などに隠れていて、同じ区切りか後の区切りのスクリプトが、`<template>`の場所へ移す
 */
function shownAt({ delivered }: LabState, text: RegExp): number {
  const parts = delivered.html.flatMap((chunk, at) => chunk.text.split(new RegExp(`(?=${HIDDEN})`)).map((html) => ({ at, html })));
  const enter = (part?: (typeof parts)[number]): number => {
    if (!part) return Number.POSITIVE_INFINITY;
    const [id] = /S:[\da-f]+/.exec(new RegExp(`^${HIDDEN}`).exec(part.html)?.[0] ?? "") ?? [];
    if (!id) return part.at;
    // $RCは、待っていたSuspenseを開く。$RSは、隠れたままの中身どうしをつなぐ
    const moves = new RegExp(`\\$RC\\("(B:[\\da-f]+)","${id}"|\\$RS\\("${id}","(P:[\\da-f]+)"`);
    const mover = parts.find(({ html }) => moves.test(html));
    const [, boundary, placeholder] = moves.exec(mover?.html ?? "") ?? [];
    const place = parts.find(({ html }) => html.includes(`<template id="${boundary ?? placeholder}"`));
    return Math.max(part.at, mover?.at ?? 0, enter(place));
  };
  return enter(parts.find(({ html }) => text.test(wordsIn(html))));
}

/** あとから届く中身のうち、earlyが先に画面へ入ったか。文字は、空白を外して比べる。1つの`Suspense`の中では、早く届いた物も、遅い物を隠れたまま待つ */
export function comesFirst(state: LabState, early: RegExp, late: RegExp): boolean {
  const [from, until] = [early, late].map((text) => shownAt(state, text));
  return from > 0 && from < until && until < Number.POSITIVE_INFINITY;
}

/** `aria-current`に`page`か`true`を付けたリンクの文字。中をspanなどで囲んでいても読み取る */
export const currentLinks = ({ html }: LabState): string[] =>
  [...html.matchAll(/<a\b((?:"[^"]*"|[^">])*)>([\s\S]*?)<\/a>/g)]
    .filter(([, attributes]) => / aria-current="(page|true)"/.test(attributes))
    .map(([, , inner]) => textInHtml(inner));

/** 記録の中で、いちばん新しいリクエストの行。prefetchは除く。書き換えたあと、新しい画面が出るまでは、前のコードの記録なので空にする */
export function lastRequest(state: LabState): LogEntry[] {
  if (state.stale) return [];
  const head = state.log.findLast((entry) => entry.kind === "request" && entry.via !== "prefetch" && entry.via !== "build");
  return head ? state.log.filter((entry) => entry.id === head.id || entry.request === head.id) : [];
}

/** 直近のリクエストで、そのファイルがサーバーで動いたか */
export const ran = (state: LabState, file: string): boolean =>
  lastRequest(state).some((entry) => entry.file === file && entry.kind !== "ssr" && entry.kind !== "error");

/** 1度でも、記録に合う行が出たか */
export const logged = (state: LabState, test: (entry: LogEntry) => boolean): boolean => state.log.some(test);

/** その間違いが、いま出ているか（core/problems.tsの種類の名前） */
export const failed = (state: LabState, code: string): boolean => state.problems.some((problem) => problem.code === code);

/** 押したとき、もうブラウザで反応したか。前のコードで押した記録も数える */
export const clicked = (state: LabState, text: string): boolean =>
  state.clicks.some((click) => click.hydrated && click.text.includes(text));

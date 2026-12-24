import { textInHtml } from "../core/html-text";
import type { FilePlace, LabState, LogEntry, Visit } from "../core/types";

/** ミッションの判定でよく使う、短い問い合わせ */

/** そのURLを開けたか（200で表示されたか）。viaで、画面の中の移動だけに絞れる */
export const opened = (state: LabState, url: string, via?: Visit["via"]): boolean =>
  state.visits.some((visit) => visit.url === url && visit.status < 400 && (!via || visit.via === via));

/** いまの画面に、その文字がすべて出ているか */
export const said = (state: LabState, ...texts: string[]): boolean => texts.every((text) => state.text.includes(text));

/** そのファイルが、その側で動いているか。組み立てられないコードの間は、前のコードの画面が残っているので、数えない */
export const runsOn = ({ places, problems }: LabState, file: string, side: FilePlace): boolean =>
  places[file] === side && !problems.some(({ phase, warning }) => phase === "build" && !warning);

/** 最初に届いたHTMLに、あとから入れ替わる場所が2つ以上あるか。1つの`Suspense`の中では、早く届いた物も隠れたまま待つ */
export const isApart = ({ delivered }: LabState): boolean => (delivered.html[0]?.text.match(/<template id="B:/g) ?? []).length >= 2;

/** `aria-current`に`page`か`true`を付けたリンクの文字。中をspanなどで囲んでいても読み取る */
export const currentLinks = ({ html }: LabState): string[] =>
  [...html.matchAll(/<a\b((?:"[^"]*"|[^">])*)>([\s\S]*?)<\/a>/g)]
    .filter(([, attributes]) => / aria-current="(page|true)"/.test(attributes))
    .map(([, , inner]) => textInHtml(inner));

/** 記録の中で、いちばん新しいリクエストの行。prefetchは除く */
export function lastRequest(state: LabState): LogEntry[] {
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

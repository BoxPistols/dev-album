import type { LabMission, ReactLabState } from "../types";

/** エラーも無く動き終えたのに、画面に何も描かれていないか */
export const isEmptyScreen = ({ html, loading, problems, requests }: ReactLabState): boolean =>
  html === "" && !loading && problems.length === 0 && requests.every(({ status }) => status !== undefined);

/** 何も描かれていないときに、見る所 */
export const emptyHint = ({ url }: Pick<ReactLabState, "url">, singlePage: boolean): string =>
  singlePage
    ? "部品が、表示する内容を`return`しているかを見ます"
    : `\`${url}\`に合う\`Route\`があるか、\`element\`に\`<Works />\`の形で部品を渡しているかを見ます`;

/** いま満たしているミッション。組み立てられないコードの間は、前のコードの画面が残っているので、判定しない */
export const metMissions = (missions: readonly LabMission[], state: ReactLabState): string[] =>
  state.problems.some(({ phase, warning }) => phase === "build" && !warning)
    ? []
    : missions.filter(({ done }) => done(state)).map(({ id }) => id);

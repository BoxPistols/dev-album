import type { BandMission, BandPart, BandPlan, BandSample, BandView, Stage } from "./types";

/** その時刻の段階 */
export const stageAt = ({ stages }: BandPart, time: number): Stage => stages.findLast(([from]) => from <= time)?.[1] ?? "idle";

export interface Span {
  stage: Stage;
  from: number;
  to: number;
}

/** 帯に描く区間。何もしていない間は描かない */
export const spansOf = ({ stages }: BandPart, length: number): Span[] =>
  stages
    .map(([from, stage], i) => ({ stage, from, to: stages[i + 1]?.[0] ?? length }))
    .filter(({ stage, from, to }) => stage !== "idle" && to > from);

/** いまの時刻の説明 */
export const momentAt = ({ moments }: BandPlan, time: number) => moments.findLast(({ at }) => at <= time) ?? moments[0];

/** 段送りの行き先。端では動かない */
export function stepTo({ moments }: BandPlan, time: number, direction: 1 | -1): number {
  const next = direction === 1 ? moments.find(({ at }) => at > time) : moments.findLast(({ at }) => at < time);
  return next?.at ?? time;
}

/** いま新しく達成したミッションの名前 */
export const newlySeen = (missions: readonly BandMission[], achieved: ReadonlySet<string>, view: BandView): string[] =>
  missions.filter(({ id, done }) => !achieved.has(id) && done(view)).map(({ id }) => id);

const VISIBLE: readonly Stage[] = ["fallback", "shown", "ready"];

/** はじめて何かが見える時刻と、すべての部分が最後の段階（中身が見える・押せる）になる時刻 */
export function milestonesOf({ parts }: BandPlan): { seen: number; complete: number } {
  const firstSeen = ({ stages }: BandPart) => stages.find(([, stage]) => VISIBLE.includes(stage))?.[0] ?? Infinity;
  return {
    seen: Math.min(...parts.map(firstSeen)),
    complete: Math.max(...parts.map(({ stages }) => stages.at(-1)?.[0] ?? 0)),
  };
}

export const formatTime = (ms: number): string => `${(ms / 1000).toFixed(1)}秒`;

/** 書き方の間違い。テストで、すべての見本にかける */
export function checkBand({ length, plans, missions = [] }: BandSample): string[] {
  const problems: string[] = [];
  if (new Set(missions.map(({ id }) => id)).size !== missions.length) problems.push("ミッションの名前が重なっています");
  for (const { id, done } of missions) {
    if (done({ plan: plans[0].id, time: 0 })) problems.push(`${id}: はじめから達成しています`);
    if (!plans.some((plan) => plan.moments.some(({ at }) => done({ plan: plan.id, time: at }))))
      problems.push(`${id}: 段送りで止まる時刻では、達成できません`);
  }
  for (const { id, parts, moments } of plans) {
    const times = moments.map(({ at }) => at);
    if (times[0] !== 0) problems.push(`${id}: はじめの説明（0ミリ秒）がありません`);
    if (times.some((at, i) => i > 0 && at <= times[i - 1])) problems.push(`${id}: 説明が時刻の順に並んでいません`);
    for (const { label, stages } of parts) {
      if (stages[0]?.[0] !== 0) problems.push(`${id}/${label}: 0ミリ秒の段階がありません`);
      if (stages.some(([at], i) => i > 0 && at <= stages[i - 1][0])) problems.push(`${id}/${label}: 段階が時刻の順に並んでいません`);
      const last = stages.at(-1)?.[1];
      if (last !== "shown" && last !== "ready") problems.push(`${id}/${label}: 最後が、見える段階（shownかready）になっていません`);
      for (const [at] of stages) {
        if (at >= length) problems.push(`${id}/${label}: ${at}ミリ秒が、帯の外にあります`);
        if (!times.includes(at)) problems.push(`${id}/${label}: ${at}ミリ秒の説明がありません`);
      }
    }
  }
  return problems;
}

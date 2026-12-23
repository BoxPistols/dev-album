export interface PracticeSite {
  name: string;
  /** 返事が届くまでの秒数。返事をしないサイトはInfinity */
  delay: number;
}

/** 練習用のサイト。待ち時間は、tutorials/go/practice/sites.goと同じ */
export const PRACTICE_SITES: readonly PracticeSite[] = [
  { name: "駅前カフェ", delay: 0.3 },
  { name: "みなみ図書館", delay: 0.8 },
  { name: "散歩の写真帖", delay: 1.2 },
  { name: "角のパン屋", delay: 0.5 },
];

export interface Fetching {
  name: string;
  /** 取りに行き始めた時刻と、終わった時刻（秒） */
  start: number;
  end: number;
  /** 待つ時間を過ぎて、あきらめたか */
  timedOut: boolean;
}

/** 同時に取りに行く数をlimitまで、1つを待つ時間をtimeoutまでとしたときの予定 */
export function schedule(
  sites: readonly PracticeSite[],
  limit = Infinity,
  timeout = Infinity,
): Fetching[] {
  /** 空く時刻。limitの数だけ場所がある */
  const slots = Array.from({ length: Math.min(limit, sites.length) }, () => 0);
  return sites.map(({ name, delay }) => {
    const slot = slots.indexOf(Math.min(...slots));
    const start = slots[slot];
    const end = start + Math.min(delay, timeout);
    slots[slot] = end;
    return { name, start, end, timedOut: delay > timeout };
  });
}

/** 全部のサイトが終わる時刻 */
export const totalOf = (fetchings: readonly Fetching[]) =>
  Math.max(...fetchings.map((f) => f.end));

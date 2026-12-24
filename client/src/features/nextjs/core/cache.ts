/** キャッシュの期限の計算。時刻はすべて秒で受け取る */

export interface Lifetime {
  /** ブラウザが、サーバーに聞かずに使ってよい長さ */
  stale: number;
  /** この長さを過ぎたら、古い物を出しながら裏で作り直す */
  revalidate: number;
  /** この長さを過ぎたら、古い物は出さない */
  expire: number;
}

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const FOREVER = Number.POSITIVE_INFINITY;

/** cacheLifeに渡せる名前。Next.js 16.5.3の既定の値 */
export const PROFILES: Readonly<Record<string, Lifetime>> = {
  default: { stale: 5 * MINUTE, revalidate: 15 * MINUTE, expire: FOREVER },
  seconds: { stale: 30, revalidate: 1, expire: MINUTE },
  minutes: { stale: 5 * MINUTE, revalidate: MINUTE, expire: HOUR },
  hours: { stale: 5 * MINUTE, revalidate: HOUR, expire: DAY },
  days: { stale: 5 * MINUTE, revalidate: DAY, expire: 7 * DAY },
  weeks: { stale: 5 * MINUTE, revalidate: 7 * DAY, expire: 30 * DAY },
  max: { stale: 5 * MINUTE, revalidate: 30 * DAY, expire: 365 * DAY },
};

export function lifetimeOf(profile: string | Partial<Lifetime>): Lifetime {
  if (typeof profile !== "string")
    return { ...PROFILES.default, ...profile };
  const found = PROFILES[profile];
  if (!found) throw new Error(`Unknown \`cacheLife()\` profile "${profile}"`);
  return found;
}

/** 入れ子の中でいちばん短い期限に合わせる */
export function shortest(a: Lifetime, b: Lifetime): Lifetime {
  return {
    stale: Math.min(a.stale, b.stale),
    revalidate: Math.min(a.revalidate, b.revalidate),
    expire: Math.min(a.expire, b.expire),
  };
}

/** 作り置きの画面に入れない、短い期限か */
export function isShortLived({ revalidate, expire }: Lifetime): boolean {
  return revalidate === 0 || expire < 5 * MINUTE;
}

export interface CacheEntry<T> {
  value: T;
  storedAt: number;
  life: Lifetime;
  tags: readonly string[];
}

export type Freshness = "fresh" | "stale" | "expired";

/** いつ起きたか。同じ時刻の中の前後は、起きた順の番号で決める */
export interface Moment {
  at: number;
  order: number;
}

/** 古くする印（stale）か、捨てる印（expired） */
interface TagMark extends Moment {
  kind: "stale" | "expired";
}

interface ReadOptions {
  /** いま表示しているページの道。revalidatePathで捨てるために見る */
  softTags?: readonly string[];
  /** 同じリクエストの中で印を付けたタグ。古くするだけの印でも、自分の書き込みを読めるように捨てる */
  justMarked?: ReadonlySet<string>;
  /** 残したときの期限の代わりに使う。fetchは、いま書いてある期限で古さを決める */
  revalidate?: number;
}

/** 残しておく場所。タグで、まとめて古くする・捨てる */
export class CacheStore<T> {
  private entries = new Map<string, CacheEntry<T> & { order: number }>();
  /** 本物と同じく、あとから付いた印だけを覚える */
  private marks = new Map<string, TagMark>();
  private count = 0;

  get(
    key: string,
    now: number,
    { softTags = [], justMarked = new Set(), revalidate }: ReadOptions = {},
  ): { value: T; freshness: "fresh" | "stale"; life: Lifetime } | null {
    const saved = this.entries.get(key);
    if (!saved) return null;
    const entry = revalidate === undefined ? saved : { ...saved, life: { ...saved.life, revalidate } };
    const freshness = this.freshnessOf(entry, now, softTags, justMarked);
    return freshness === "expired"
      ? null
      : { value: entry.value, freshness, life: entry.life };
  }

  private freshnessOf(
    { storedAt, order, life, tags }: CacheEntry<T> & { order: number },
    now: number,
    softTags: readonly string[],
    justMarked: ReadonlySet<string>,
  ): Freshness {
    const age = now - storedAt;
    let result: Freshness =
      age >= life.expire ? "expired" : age >= life.revalidate ? "stale" : "fresh";
    for (const tag of [...tags, ...softTags]) {
      const mark = this.marks.get(tag);
      if (!mark || mark.at < storedAt || (mark.at === storedAt && mark.order < order)) continue;
      if (mark.kind === "expired" || justMarked.has(tag)) return "expired";
      if (result === "fresh") result = "stale";
    }
    return result;
  }

  moment(at: number): Moment {
    return { at, order: ++this.count };
  }

  /** madeは、印との前後を比べる時点。省くと、残したとき */
  set(key: string, entry: CacheEntry<T>, made = this.moment(entry.storedAt)): void {
    this.entries.set(key, { ...entry, storedAt: made.at, order: made.order });
  }

  /** そのタグの付いた物を、古くする（stale）か、捨てる（expired） */
  mark(tag: string, now: number, kind: TagMark["kind"]): void {
    this.marks.set(tag, { ...this.moment(now), kind });
  }

  clear(): void {
    this.entries.clear();
    this.marks.clear();
  }
}

/** 期限を、next buildの一覧と同じ短い形にする（例: 1h） */
export function formatSeconds(seconds: number): string {
  if (!Number.isFinite(seconds)) return "";
  if (seconds >= 365 * DAY) return `${Math.round(seconds / (365 * DAY))}y`;
  if (seconds >= 7 * DAY && seconds % (7 * DAY) === 0)
    return `${seconds / (7 * DAY)}w`;
  if (seconds >= DAY) return `${Math.round(seconds / DAY)}d`;
  if (seconds >= HOUR) return `${Math.round(seconds / HOUR)}h`;
  if (seconds >= MINUTE) return `${Math.round(seconds / MINUTE)}m`;
  return `${seconds}s`;
}

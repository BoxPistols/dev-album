// ブラウザが控え（キャッシュ）を使うかどうかを決める流れ。RFC 9111の、鮮度と再検証の考え方にあたる

export const POLICIES = ["max-age=60", "no-cache", "no-store"] as const;
export type Policy = (typeof POLICIES)[number];

/** 本文を付けた返事と、本文の無い304の、おおよその大きさ（バイト） */
export const FULL_BYTES = 1200;
export const NOT_MODIFIED_BYTES = 120;

interface Stored {
  revision: number;
  /** 控えた時刻、または「変わっていない」と確かめた時刻（秒） */
  storedAt: number;
}

export type Route = "network" | "cache" | "validated";

export interface View {
  id: number;
  at: number;
  route: Route;
  /** 画面に出た内容が、何回目の書き換えのものか */
  revision: number;
  /** そのときサーバーにあった最新の内容 */
  latest: number;
  bytes: number;
  note: string;
}

export interface BrowserState {
  policy: Policy;
  now: number;
  /** サーバーの記事を書き換えた回数 */
  revision: number;
  stored: Stored | null;
  /** 古い順 */
  views: View[];
}

export const startBrowser = (policy: Policy): BrowserState => ({
  policy,
  now: 0,
  revision: 1,
  stored: null,
  views: [],
});

const maxAgeOf = (policy: Policy) =>
  policy === "max-age=60" ? 60 : policy === "no-cache" ? 0 : null;

/** 控えの鮮度の残り（秒）。控えが無ければnull、古ければ0 */
export function freshFor({ policy, stored, now }: BrowserState): number | null {
  const maxAge = maxAgeOf(policy);
  if (!stored || maxAge === null) return null;
  return Math.max(0, stored.storedAt + maxAge - now);
}

/** ページを1回開く。通信するか、控えを使うかを決める */
export function openPage(state: BrowserState): BrowserState {
  const { policy, now, revision, stored, views } = state;
  const left = freshFor(state);
  const record = (
    view: Pick<View, "route" | "revision" | "bytes" | "note">,
    next: Stored | null,
  ): BrowserState => ({
    ...state,
    stored: next,
    views: [
      ...views,
      { ...view, id: views.length + 1, at: now, latest: revision },
    ],
  });

  if (stored && left !== null && left > 0) {
    return record(
      {
        route: "cache",
        revision: stored.revision,
        bytes: 0,
        note: `控えが新しいうち（あと${left}秒）なので、サーバーに聞かずに控えを出した`,
      },
      stored,
    );
  }
  if (stored && stored.revision === revision) {
    return record(
      {
        route: "validated",
        revision,
        bytes: NOT_MODIFIED_BYTES,
        note: "控えのETagを付けて聞き、304が返ったので控えを出した",
      },
      { ...stored, storedAt: now },
    );
  }
  return record(
    {
      route: "network",
      revision,
      bytes: FULL_BYTES,
      note: stored
        ? "控えのETagを付けて聞き、変わっていたので200で全文を受け取った"
        : policy === "no-store" && views.length > 0
          ? "控えを残していないので、200で全文を受け取り直した"
          : "控えが無いので、200で全文を受け取った",
    },
    policy === "no-store" ? null : { revision, storedAt: now },
  );
}

export const passSeconds = (
  state: BrowserState,
  seconds: number,
): BrowserState => ({ ...state, now: state.now + seconds });

export const rewrite = (state: BrowserState): BrowserState => ({
  ...state,
  revision: state.revision + 1,
});

export interface CacheMission {
  id: string;
  title: string;
  hint?: string;
  done: (state: BrowserState) => boolean;
}

const last = ({ views }: BrowserState) => views.at(-1);

export const CACHE_MISSIONS: CacheMission[] = [
  {
    id: "no-request",
    title: "max-age=60で2回開き、2回目の通信が0バイトになるのを見る",
    done: (state) => last(state)?.route === "cache",
  },
  {
    id: "stale",
    title: "記事を書き換えてから開き、前の内容が出るのを見る",
    hint: "max-age=60のまま、1回開いて控えを作り、書き換えてすぐに開く",
    done: (state) => {
      const view = last(state);
      return view !== undefined && view.revision < view.latest;
    },
  },
  {
    id: "validate",
    title: "no-cacheで2回開き、304で確かめてから控えを使うのを見る",
    done: (state) =>
      state.policy === "no-cache" && last(state)?.route === "validated",
  },
];

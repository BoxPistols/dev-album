// useEffectとfetchで一覧を取るときの、data・loading・errorの動きを再現する純関数。
// 本文のuseUserと同じ流れ。返事が届く順は、画面のボタンで決める

export const OUTCOMES = ["success", "empty", "error", "offline"] as const;
export type Outcome = (typeof OUTCOMES)[number];

export interface Order {
  id: number;
  item: string;
}

export const ORDERS: Record<number, Order[]> = {
  41: [
    { id: 98, item: "ノート" },
    { id: 99, item: "ボールペン" },
  ],
  42: [{ id: 100, item: "付箋" }],
};

export const USER_IDS = [41, 42];

export interface Request {
  id: number;
  userId: number;
  status: "waiting" | "delivered" | "aborted";
  /** 届いた返事の種類 */
  outcome?: Outcome;
}

export interface FetchState {
  /** いま画面で選んでいる人。useEffectの依存配列に入っている値 */
  userId: number;
  /** 前のリクエストをAbortControllerで中断するか */
  abort: boolean;
  requests: Request[];
  data: Order[] | null;
  /** dataが誰の注文か。コードには無い値で、食い違いを見つけるために持つ */
  dataOf: number | null;
  loading: boolean;
  error: string | null;
}

const run = (state: FetchState, userId: number): FetchState => ({
  ...state,
  userId,
  loading: true,
  error: null,
  requests: [
    // 後始末の関数が、前のリクエストを中断する
    ...state.requests.map((r): Request =>
      state.abort && r.status === "waiting" ? { ...r, status: "aborted" } : r,
    ),
    { id: state.requests.length + 1, userId, status: "waiting" },
  ],
});

/** 画面を開いた直後。1件目のリクエストが出て、返事を待っている */
export const mount = (abort = false): FetchState =>
  run(
    {
      userId: USER_IDS[0],
      abort,
      requests: [],
      data: null,
      dataOf: null,
      loading: true,
      error: null,
    },
    USER_IDS[0],
  );

/** 人を選び直す、またはもう一度取得する */
export const request = run;

/** 待っているリクエストに、返事を届ける */
export function deliver(
  state: FetchState,
  id: number,
  outcome: Outcome,
): FetchState {
  const target = state.requests.find((r) => r.id === id);
  if (target?.status !== "waiting") return state;
  const next: FetchState = {
    ...state,
    requests: state.requests.map((r) =>
      r.id === id ? { ...r, status: "delivered", outcome } : r,
    ),
    loading: false,
  };
  if (outcome === "error") return { ...next, error: "HTTP 500" };
  if (outcome === "offline") return { ...next, error: "Failed to fetch" };
  return {
    ...next,
    data: outcome === "empty" ? [] : (ORDERS[target.userId] ?? []),
    dataOf: target.userId,
  };
}

export type Branch = "loading" | "error" | "empty" | "list";

/** 画面のコードの、上から順に当てはまったところ */
export function branchOf({ loading, error, data }: FetchState): Branch {
  if (loading) return "loading";
  if (error || data === null) return "error";
  return data.length === 0 ? "empty" : "list";
}

/** 選んでいる人と、出ている注文の持ち主が食い違っている */
export const isMixedUp = (state: FetchState): boolean =>
  branchOf(state) === "list" && state.dataOf !== state.userId;

export const VIEW_CODE = `if (loading) return <Skeleton />;
if (error) return <ErrorMessage onRetry={refetch} />;
if (data.length === 0) return <Empty />;
return <OrderList orders={data} />;`;

export const BRANCH_LINE: Record<Branch, number> = {
  loading: 1,
  error: 2,
  empty: 3,
  list: 4,
};

export interface StateMission {
  id: string;
  title: string;
  hint?: string;
  done: (state: FetchState) => boolean;
}

const retried = ({ requests }: FetchState) =>
  requests.some(
    (failed) =>
      (failed.outcome === "error" || failed.outcome === "offline") &&
      requests.some((r) => r.id > failed.id && r.userId === failed.userId),
  );

/** 前の人へのリクエストは中断され、いま選んでいる人の注文が出ている */
const kept = (state: FetchState) =>
  branchOf(state) === "list" &&
  !isMixedUp(state) &&
  state.requests.some(
    (r) => r.status === "aborted" && r.userId !== state.userId,
  );

export const STATE_MISSIONS: StateMission[] = [
  {
    id: "list",
    title: "成功と0件の返事を1回ずつ届けて、一覧と空の表示を見比べる",
    hint: "1つ届けたら、人を切り替えると次のリクエストが出る。「サーバーの返し方」を0件にして届ける",
    done: ({ requests }) =>
      requests.some((r) => r.outcome === "success") &&
      requests.some((r) => r.outcome === "empty"),
  },
  {
    id: "error",
    title: "失敗の返事を届けてエラーの表示を出し、もう一度取得する",
    hint: "エラーの表示の中にある「もう一度取得する」を押すと、待機中に戻る",
    done: retried,
  },
  {
    id: "mixed",
    title: "42番に切り替え、返事を逆の順に届けて、別の人の注文を出してしまう",
    hint: "中断は「しない」のまま。41番の返事を届ける前に42番へ切り替え、42番、41番の順に届ける",
    done: isMixedUp,
  },
  {
    id: "abort",
    title: "中断を「する」にして同じことをして、食い違いが起きないのを見る",
    done: kept,
  },
];

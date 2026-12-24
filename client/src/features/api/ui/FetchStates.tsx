import { useState } from "react";
import { AlertTriangle, Inbox, RotateCcw } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import CodeLines from "@/features/course/ui/CodeLines";
import LabFrame from "@/features/course/ui/LabFrame";
import Verdict from "@/features/course/ui/Verdict";
import { SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import {
  BRANCH_LINE,
  STATE_MISSIONS,
  USER_IDS,
  VIEW_CODE,
  branchOf,
  deliver,
  isMixedUp,
  mount,
  request,
  type FetchState,
  type Outcome,
  type Request,
} from "../states/fetchStates";
import AchievedNote from "./AchievedNote";
import Missions from "./Missions";
import { useAchievements } from "./useAchievements";

const OUTCOME_ITEMS: { label: string; value: Outcome }[] = [
  { label: "成功", value: "success" },
  { label: "0件", value: "empty" },
  { label: "500で失敗", value: "error" },
  { label: "通信が切れる", value: "offline" },
];

const REQUEST_STATUS: Record<Request["status"], string> = {
  waiting: "待機中",
  delivered: "届いた",
  aborted: "中断した",
};

function Screen({
  state,
  onRetry,
}: {
  state: FetchState;
  onRetry: () => void;
}) {
  const branch = branchOf(state);
  return (
    <div className="flex h-64 flex-col overflow-hidden rounded-xl border border-border bg-card">
      <p className="border-b border-border px-3 py-2 text-sm font-bold text-foreground">
        {state.userId}番の人の注文
      </p>
      <div role="status" className="flex-1 overflow-auto p-3 text-sm">
        {branch === "loading" && (
          <div>
            <p className="text-xs text-muted-foreground">読み込み中</p>
            <div aria-hidden="true" className="mt-2 space-y-2">
              {["w-3/4", "w-1/2", "w-2/3"].map((width) => (
                <div key={width} className={`h-5 rounded bg-muted ${width}`} />
              ))}
            </div>
          </div>
        )}
        {branch === "error" && (
          <div className="space-y-2">
            <p className="flex items-start gap-1.5 text-red-700 dark:text-red-300">
              <AlertTriangle
                size={16}
                aria-hidden="true"
                className="mt-0.5 shrink-0"
              />
              注文を読み込めませんでした（{state.error}）
            </p>
            <button
              type="button"
              onClick={onRetry}
              className={SECONDARY_BUTTON}
            >
              <RotateCcw size={14} aria-hidden="true" />
              もう一度取得する
            </button>
          </div>
        )}
        {branch === "empty" && (
          <p className="flex items-start gap-1.5 text-foreground">
            <Inbox size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            まだ注文はありません
          </p>
        )}
        {branch === "list" && (
          <ul className="space-y-2 text-foreground">
            {state.data?.map((order) => (
              <li
                key={order.id}
                className="rounded-lg border border-border px-3 py-1.5"
              >
                {order.item}
                <span className="ml-2 text-xs text-muted-foreground">
                  注文{order.id}（{state.dataOf}番の人）
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/** 一覧を取る画面の、待機・成功・0件・失敗の表示と、返事の順番が入れ替わる場面を試す */
export default function FetchStates() {
  const [state, setState] = useState(() => mount());
  const [outcome, setOutcome] = useState<Outcome>("success");
  const { achieved, latest, add } = useAchievements("react-fetch");

  const commit = (next: FetchState) => {
    setState(next);
    add(STATE_MISSIONS.filter((m) => m.done(next)).map((m) => m.id));
  };
  const values = [
    ["loading", String(state.loading)],
    ["error", state.error ? `Error: ${state.error}` : "null"],
    ["data", state.data ? `${state.data.length}件の配列` : "null"],
  ];

  return (
    <LabFrame
      title="返事を届ける順番と中身を、自分で決める"
      hint="画面は開いた直後で、41番の人の注文を待っています。返し方を選んで「返事を届ける」を押すと、3つの値と画面が変わります。"
    >
      <Missions missions={STATE_MISSIONS} achieved={achieved} />

      <div className="grid gap-3 sm:grid-cols-2">
        <Choices
          label="だれの注文を見るか（userId）"
          showLabel
          items={USER_IDS.map((id) => ({ label: `${id}番`, value: id }))}
          value={state.userId}
          onPick={(userId) => {
            // 同じ値を選んでも、依存配列は変わらないので取り直さない
            if (userId !== state.userId) commit(request(state, userId));
          }}
        />
        <Choices
          label="切り替えたとき、前のリクエストを中断（選び直すと最初に戻ります）"
          showLabel
          items={[
            { label: "しない", value: false },
            { label: "する", value: true },
          ]}
          value={state.abort}
          onPick={(abort) => setState(mount(abort))}
        />
      </div>

      <div className="space-y-2 rounded-xl border border-border bg-card p-3">
        <Choices
          label="サーバーの返し方"
          showLabel
          items={OUTCOME_ITEMS}
          value={outcome}
          onPick={setOutcome}
        />
        <p className="text-xs text-muted-foreground">送ったリクエスト</p>
        <ul className="h-32 space-y-1 overflow-auto">
          {state.requests.toReversed().map((r) => (
            <li
              key={r.id}
              tabIndex={-1}
              className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-foreground"
            >
              <span className="font-mono">
                #{r.id} GET /api/users/{r.userId}/orders
              </span>
              {r.status === "waiting" ? (
                <button
                  type="button"
                  aria-label={`返事を届ける（#${r.id}）`}
                  onClick={(e) => {
                    // 押すとボタンが消えるので、焦点を同じ行に残す
                    e.currentTarget.closest("li")?.focus();
                    commit(deliver(state, r.id, outcome));
                  }}
                  className={SECONDARY_BUTTON}
                >
                  返事を届ける
                </button>
              ) : (
                <span className="text-muted-foreground">
                  {REQUEST_STATUS[r.status]}
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <Screen
          state={state}
          onRetry={() => commit(request(state, state.userId))}
        />
        <div className="min-w-0 space-y-3">
          <dl className="grid grid-cols-[5rem_minmax(0,1fr)] gap-y-1 rounded-xl border border-border bg-card p-3 font-mono text-xs text-foreground">
            {values.map(([name, value]) => (
              <div key={name} className="contents">
                <dt className="text-muted-foreground">{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <CodeLines source={VIEW_CODE} active={BRANCH_LINE[branchOf(state)]} />
        </div>
      </div>
      <div role="status" className="min-h-10">
        {isMixedUp(state) && (
          <Verdict ok={false}>
            見出しは{state.userId}番なのに、{state.dataOf}
            番の人の注文が出ています。あとから届いた古い返事が、上書きしました
          </Verdict>
        )}
      </div>
      <AchievedNote missions={STATE_MISSIONS} latest={latest} />

      <button
        type="button"
        onClick={() => setState(mount(state.abort))}
        className={SECONDARY_BUTTON}
      >
        <RotateCcw size={14} aria-hidden="true" />
        画面を開き直す
      </button>
      <p className="text-xs leading-relaxed text-muted-foreground">
        返事が届く順番はこのページの中で再現したもので、外部には何も送りません。本物では通信の速さで決まり、選べません。開発中のStrict
        Modeで起きる、2回目の実行は省いています。
      </p>
    </LabFrame>
  );
}

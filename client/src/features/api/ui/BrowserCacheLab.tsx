import { useState } from "react";
import {
  ArrowDownToLine,
  Clock,
  HardDrive,
  Pencil,
  RefreshCw,
  type LucideIcon,
} from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import {
  CACHE_MISSIONS,
  POLICIES,
  freshFor,
  openPage,
  passSeconds,
  rewrite,
  startBrowser,
  type BrowserState,
  type Route,
} from "../cache/browserCache";
import AchievedNote from "./AchievedNote";
import Missions from "./Missions";
import { useAchievements } from "./useAchievements";

const ROUTES: Record<Route, { icon: LucideIcon; label: string }> = {
  network: { icon: ArrowDownToLine, label: "200で全文" },
  validated: { icon: RefreshCw, label: "304で確認" },
  cache: { icon: HardDrive, label: "通信なし" },
};

const TITLE = (revision: number) => `記事の第${revision}稿`;

/** ブラウザの控えの動き。Cache-Controlを選び、開く・時間を進める・書き換えるを組み合わせる */
export default function BrowserCacheLab() {
  const [state, setState] = useState(() => startBrowser(POLICIES[0]));
  const { achieved, latest, add } = useAchievements("browser-cache");
  const view = state.views.at(-1);
  const left = freshFor(state);

  const commit = (next: BrowserState) => {
    setState(next);
    add(CACHE_MISSIONS.filter((m) => m.done(next)).map((m) => m.id));
  };

  return (
    <LabFrame
      title="ブラウザが控えを使う場面を見る"
      hint="同じ記事のページを何度か開きます。Cache-Controlの値によって、サーバーに聞くかどうかが変わります。"
    >
      <Missions missions={CACHE_MISSIONS} achieved={achieved} />
      <Choices
        label="サーバーが返すCache-Control（選び直すと、控えと記録も最初に戻ります）"
        showLabel
        items={POLICIES.map((policy) => ({ label: policy, value: policy }))}
        value={state.policy}
        onPick={(policy) => setState(startBrowser(policy))}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => commit(openPage(state))}
          className={PRIMARY_BUTTON}
        >
          ページを開く
        </button>
        <button
          type="button"
          onClick={() => commit(passSeconds(state, 30))}
          className={SECONDARY_BUTTON}
        >
          <Clock size={14} aria-hidden="true" />
          30秒進める
        </button>
        <button
          type="button"
          onClick={() => commit(rewrite(state))}
          className={SECONDARY_BUTTON}
        >
          <Pencil size={14} aria-hidden="true" />
          サーバーの記事を書き換える
        </button>
      </div>

      <dl className="grid gap-2 text-sm text-foreground sm:grid-cols-3">
        {[
          ["サーバーにある内容", TITLE(state.revision)],
          [
            "ブラウザの控え",
            state.stored
              ? `${TITLE(state.stored.revision)}（${left ? `あと${left}秒は聞かずに使う` : "使う前にサーバーへ聞く"}）`
              : "無い",
          ],
          [
            "画面に出ている内容",
            view ? TITLE(view.revision) : "まだ開いていない",
          ],
        ].map(([name, value]) => (
          <div
            key={name}
            className="min-h-20 rounded-lg border border-border bg-card px-3 py-2"
          >
            <dt className="text-xs text-muted-foreground">{name}</dt>
            <dd className="mt-1">{value}</dd>
          </div>
        ))}
      </dl>
      <p role="status" className="min-h-10 text-sm text-foreground">
        {view && (
          <>
            <span className="sr-only">{view.id}回目: </span>
            {view.note}
            {view.revision < view.latest &&
              "。サーバーの記事は、もう書き換わっている"}
          </>
        )}
      </p>
      <AchievedNote missions={CACHE_MISSIONS} latest={latest} />
      <div
        role="region"
        aria-label="開いた記録"
        tabIndex={0}
        className="h-56 overflow-auto rounded-xl border border-border bg-card focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <table className="w-full text-left text-xs text-foreground">
          <thead className="sticky top-0 bg-card text-muted-foreground">
            <tr>
              {["時刻", "どこから", "通信量", "出た内容"].map((column) => (
                <th
                  key={column}
                  scope="col"
                  className="border-b border-border px-3 py-2 font-medium whitespace-nowrap"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {state.views.toReversed().map((v) => {
              const { icon: Icon, label } = ROUTES[v.route];
              return (
                <tr key={v.id} className="border-b border-border">
                  <td className="px-3 py-2 whitespace-nowrap">{v.at}秒</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1">
                      <Icon size={13} aria-hidden="true" />
                      {label}
                    </span>
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {v.bytes}バイト
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    第{v.revision}稿{v.revision < v.latest && "（最新は別）"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <ul className="space-y-1 text-xs leading-relaxed text-muted-foreground">
        <li>
          時刻と通信はこのページの中で再現したもので、外部には何も送りません。通信量は、見比べるための仮の数字です。
        </li>
        <li>
          no-cacheは、控えを使う前に毎回サーバーへ聞くという指示です。残り時間の無い控えと同じ流れになります。
        </li>
        <li>再読み込みのボタンや、途中の中継サーバーの控えは省いています。</li>
      </ul>
    </LabFrame>
  );
}

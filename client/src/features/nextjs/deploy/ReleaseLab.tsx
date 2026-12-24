import { GitBranch, GitMerge, Globe, History, RefreshCw, RotateCcw, Rocket, Upload } from "lucide-react";
import { useId, useState } from "react";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import LabFrame from "@/features/course/ui/LabFrame";
import Missions from "../ui/Missions";
import { NEWS, NEWS_ROOM, PANE } from "../ui/styles";
import {
  API_VALUES,
  BRANCH,
  canMerge,
  describeRelease,
  HEADINGS,
  latestOf,
  liveOf,
  previousOf,
  release,
  RELEASE_MISSIONS,
  START,
  type Deployment,
  type ReleaseAction,
  type Target,
} from "./releases";

/** はじめに選んである、次にpushする見出し */
const FIRST_HEADING = HEADINGS[1];

const NAMES: Record<Target, string> = { preview: "プレビュー", production: "本番" };

const SELECT =
  "min-h-11 w-full min-w-0 rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary";

function Screen({ url, target, deployment }: { url: string; target: Target; deployment: Deployment | undefined }) {
  return (
    <section aria-label={`${NAMES[target]}の画面`} className={PANE}>
      <p className="flex min-h-11 items-center gap-1.5 border-b border-border px-3 py-1.5 text-xs text-foreground">
        <Globe size={14} aria-hidden="true" className="shrink-0" />
        <strong className="shrink-0">{NAMES[target]}</strong>
        <span className="min-w-0 break-all font-mono text-muted-foreground">{url}</span>
      </p>
      <div className="min-h-36 bg-background p-3">
        {deployment ? (
          <>
            <p className="text-lg font-bold text-foreground">{deployment.heading}</p>
            <p className="mt-1 break-all text-xs leading-relaxed text-foreground">
              APIの宛先: <span className="font-mono">{deployment.api}</span>
            </p>
            <p className="mt-3 text-xs text-muted-foreground">
              デプロイ{deployment.id}番（{deployment.reason}）
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">まだありません。ブランチへpushすると作られます。</p>
        )}
      </div>
    </section>
  );
}

/** ブランチへのpushとマージ、環境変数の変更で、プレビューと本番がどう分かれるかを試す枠 */
export default function ReleaseLab() {
  const [state, setState] = useState(START);
  const [heading, setHeading] = useState<string>(FIRST_HEADING);
  const [news, setNews] = useState("いまは、mainのコードが本番に出ています。");
  const [achieved, setAchieved] = useState<ReadonlySet<string>>(new Set());
  const id = useId();

  const act = (action: ReleaseAction) => {
    const next = release(state, action);
    setNews(describeRelease(state, action));
    setState(next);
    const done = RELEASE_MISSIONS.filter((mission) => mission.done(next, action)).map((mission) => mission.id);
    if (done.length > 0) setAchieved((current) => new Set([...current, ...done]));
  };
  const reset = () => {
    setState(START);
    setHeading(FIRST_HEADING);
    setNews("はじめに戻しました。");
  };

  const live = liveOf(state);

  return (
    <LabFrame
      title="プレビューと本番の分かれ方"
      hint="GitHubとつないだVercelのプロジェクトをまねた枠です。コードと設定を変え、2つの画面がいつ変わるかを見ます。"
    >
      <Missions missions={RELEASE_MISSIONS} achieved={achieved} />
      <div className="grid gap-3 lg:grid-cols-2">
        <div className={`space-y-3 ${NEWS_ROOM}`}>
          <fieldset className="min-w-0 space-y-2 rounded-xl border border-border bg-card p-3">
            <legend className="float-left mb-2 flex w-full items-center gap-1.5 text-sm font-bold text-foreground">
              <GitBranch size={16} aria-hidden="true" />
              コード（ブランチ: <span className="font-mono text-xs">{BRANCH}</span>）
            </legend>
            <label htmlFor={`${id}-heading`} className="clear-both block text-xs text-foreground">
              ページの見出し
            </label>
            <select id={`${id}-heading`} value={heading} onChange={(event) => setHeading(event.target.value)} className={SELECT}>
              {HEADINGS.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => act({ type: "push", heading })} className={PRIMARY_BUTTON}>
                <Upload size={16} aria-hidden="true" />
                ブランチへpushする
              </button>
              <button type="button" aria-disabled={!canMerge(state)} onClick={() => act({ type: "merge" })} className={SECONDARY_BUTTON}>
                <GitMerge size={16} aria-hidden="true" />
                mainへマージする
              </button>
            </div>
          </fieldset>
          <fieldset className="min-w-0 space-y-2 rounded-xl border border-border bg-card p-3">
            <legend className="float-left mb-2 w-full text-sm font-bold text-foreground">
              環境変数 <span className="break-all font-mono text-xs">NEXT_PUBLIC_API_URL</span>
            </legend>
            {(["production", "preview"] as const).map((target) => (
              <div key={target} className="clear-both">
                <label htmlFor={`${id}-${target}`} className="mb-1 block text-xs text-foreground">
                  {NAMES[target]}の値
                </label>
                <select
                  id={`${id}-${target}`}
                  value={state.env[target]}
                  onChange={(event) => act({ type: "env", target, value: event.target.value })}
                  className={`${SELECT} font-mono text-xs`}
                >
                  {API_VALUES[target].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <button type="button" aria-disabled={state.isPinned} onClick={() => act({ type: "redeploy" })} className={SECONDARY_BUTTON}>
                <RefreshCw size={16} aria-hidden="true" />
                本番を再デプロイする
              </button>
              <button
                type="button"
                aria-disabled={!previousOf(state)}
                onClick={() => act({ type: "rollback" })}
                className={SECONDARY_BUTTON}
              >
                <History size={16} aria-hidden="true" />
                前のデプロイに戻す
              </button>
              <button type="button" aria-disabled={!state.isPinned} onClick={() => act({ type: "promote" })} className={SECONDARY_BUTTON}>
                <Rocket size={16} aria-hidden="true" />
                最新を本番にする
              </button>
            </div>
          </fieldset>
          <p role="status" className={NEWS}>
            {news}
          </p>
        </div>
        <div className="space-y-3">
          <Screen target="preview" url="shop-git-feature-title-me.vercel.app" deployment={latestOf(state, "preview")} />
          <Screen target="production" url="www.example.com" deployment={live} />
        </div>
      </div>
      <section aria-label="デプロイの一覧" className={PANE}>
        <p className="flex min-h-11 items-center justify-between gap-2 border-b border-border px-3 text-xs font-bold text-foreground">
          デプロイの一覧（新しい順）
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-foreground hover:bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <RotateCcw size={14} aria-hidden="true" />
            はじめから
          </button>
        </p>
        <ol tabIndex={0} aria-label="デプロイの一覧" className="h-40 overflow-y-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary">
          {[...state.deployments].reverse().map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 border-b border-border px-3 py-2 text-xs text-foreground">
              <span className="font-mono font-bold">{item.id}番</span>
              <span>{NAMES[item.target]}</span>
              <span>「{item.heading}」</span>
              <span className="text-muted-foreground">{item.reason}</span>
              {item.id === live.id && (
                <span className="rounded border border-primary bg-primary/10 px-1.5 py-0.5 font-bold text-primary">いま本番に出ている</span>
              )}
            </li>
          ))}
        </ol>
      </section>
      <p className="text-xs leading-relaxed text-muted-foreground">
        本物では、デプロイのたびにビルドの時間がかかり、デプロイごとのURLも作られます。ここでは、すぐに終わるものとして動かしています。
      </p>
    </LabFrame>
  );
}

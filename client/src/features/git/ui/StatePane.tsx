import type { ReactNode } from "react";
import {
  Check,
  Cloud,
  EyeOff,
  FilePen,
  FilePlus2,
  FileX2,
  Files,
  GitCommitVertical,
  Inbox,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import type { FileState, Panel, RemoteView, View } from "../core/view";
import CommitGraph from "./CommitGraph";

const FILE_STATES: Record<
  FileState,
  { label: string; icon: LucideIcon; isQuiet?: boolean }
> = {
  outside: { label: "Gitの管理の外", icon: EyeOff, isQuiet: true },
  untracked: { label: "新しい", icon: FilePlus2 },
  ignored: { label: "記録の対象外", icon: EyeOff, isQuiet: true },
  modified: { label: "変更あり", icon: FilePen },
  deleted: { label: "消した", icon: FileX2 },
  conflict: { label: "競合", icon: TriangleAlert },
  staged: { label: "ステージと同じ", icon: Check, isQuiet: true },
  recorded: { label: "記録ずみ", icon: Check, isQuiet: true },
};

const KINDS = { new: "追加", modified: "変更", deleted: "削除" } as const;
const KIND_ICONS = {
  new: FilePlus2,
  modified: FilePen,
  deleted: FileX2,
} as const;

function PanelBox({
  title,
  note,
  icon: Icon,
  isChanged,
  height,
  children,
}: {
  title: string;
  /** 何が入っている場所か */
  note: string;
  icon: LucideIcon;
  isChanged: boolean;
  /** 中身が増えても枠の大きさが変わらないように、高さを決めておく */
  height: string;
  children: ReactNode;
}) {
  return (
    <section
      className={`min-w-0 overflow-hidden rounded-xl border bg-card ${
        isChanged ? "border-primary" : "border-border"
      }`}
    >
      <div className="border-b border-border px-2 py-1.5 text-xs">
        <h4 className="flex h-5 items-center gap-1.5 font-bold text-foreground">
          <Icon size={14} aria-hidden="true" className="shrink-0" />
          {title}
          {isChanged && (
            <span className="ml-auto shrink-0 rounded bg-primary/10 px-1.5 leading-5 text-primary">
              更新
            </span>
          )}
        </h4>
        <p className="text-muted-foreground">{note}</p>
      </div>
      <div
        role="region"
        aria-label={`${title}の中身`}
        tabIndex={0}
        className={`${height} overflow-y-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary`}
      >
        {children}
      </div>
    </section>
  );
}

const Empty = ({ children }: { children: ReactNode }) => (
  <p className="p-2 text-xs leading-relaxed text-muted-foreground">
    {children}
  </p>
);

function Remote({ remote }: { remote: RemoteView }) {
  if (remote.branches.length === 0)
    return <Empty>{remote.slug} は、まだ空です</Empty>;
  return (
    <ul className="space-y-1.5 p-2 text-xs">
      {remote.branches.map(({ name, commits, more }) => (
        <li key={name}>
          <p className="break-all font-mono font-bold text-foreground">
            {name}
          </p>
          <ul>
            {commits.map((commit) => (
              <li
                key={commit.hash}
                className="flex flex-wrap items-baseline gap-x-1.5 leading-5 text-foreground"
              >
                <span className="font-mono text-muted-foreground">
                  {commit.short}
                </span>
                <span className="min-w-0 break-words">{commit.subject}</span>
                {!commit.isLocal && (
                  <span className="rounded border border-dashed border-muted-foreground px-1 text-foreground">
                    手元に無い
                  </span>
                )}
              </li>
            ))}
            {more > 0 && (
              <li className="leading-5 text-muted-foreground">ほか{more}件</li>
            )}
          </ul>
        </li>
      ))}
    </ul>
  );
}

/** 作業ツリー・ステージ・履歴・GitHubの、いまの中身 */
export default function StatePane({
  isSmall,
  view,
  changed,
  onOpen,
}: {
  isSmall: boolean;
  view: View;
  changed: readonly Panel[];
  /** ファイルの中身を見る */
  onOpen: (path: string) => void;
}) {
  const has = (panel: Panel) => changed.includes(panel);
  const files = isSmall ? "h-24" : "h-32 @2xl:h-40";
  const graph = isSmall
    ? "h-36 @2xl:h-40"
    : view.remote
      ? "h-44 @2xl:h-52"
      : "h-48 @2xl:h-80";
  return (
    <div className="grid grid-cols-2 content-start gap-2">
      <PanelBox
        title="作業ツリー"
        note="いまのファイル"
        icon={Files}
        isChanged={has("files")}
        height={files}
      >
        {view.files.length === 0 && <Empty>ファイルはありません</Empty>}
        <ul>
          {view.files.map(({ path, state }) => {
            const { label, icon: Icon, isQuiet } = FILE_STATES[state];
            return (
              <li key={path}>
                <button
                  type="button"
                  disabled={state === "deleted"}
                  onClick={() => onOpen(path)}
                  title={`${path}の中身を見る`}
                  className="block w-full px-2 py-1.5 text-left text-xs hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                >
                  <span className="block break-all font-mono text-foreground underline decoration-dotted underline-offset-2">
                    {path}
                  </span>
                  <span
                    className={`mt-0.5 flex items-center gap-1 ${
                      isQuiet
                        ? "text-muted-foreground"
                        : "font-bold text-foreground"
                    }`}
                  >
                    <Icon size={12} aria-hidden="true" className="shrink-0" />
                    {label}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </PanelBox>

      <PanelBox
        title="ステージ"
        note="次に記録するもの"
        icon={Inbox}
        isChanged={has("staged")}
        height={files}
      >
        {view.staged.length === 0 && (
          <Empty>
            {view.isRepo ? "いまは空です" : "リポジトリの中で使えます"}
          </Empty>
        )}
        <ul>
          {view.staged.map(({ path, kind }) => {
            const Icon = KIND_ICONS[kind];
            return (
              <li key={path} className="px-2 py-1.5 text-xs">
                <span className="block break-all font-mono text-foreground">
                  {path}
                </span>
                <span className="mt-0.5 flex items-center gap-1 font-bold text-foreground">
                  <Icon size={12} aria-hidden="true" className="shrink-0" />
                  {KINDS[kind]}
                </span>
              </li>
            );
          })}
        </ul>
      </PanelBox>

      <div className="col-span-2">
        <PanelBox
          title="コミットの履歴"
          note={
            !view.isRepo
              ? "ここは、まだGitのリポジトリではありません"
              : view.branch === null
                ? "ブランチを離れて、コミットを見ています"
                : `いまいるブランチ: ${view.branch}${view.isMerging ? "（マージか取り消しの途中）" : ""}`
          }
          icon={GitCommitVertical}
          isChanged={has("graph")}
          height={graph}
        >
          <CommitGraph graph={view.graph} />
        </PanelBox>
      </div>

      {view.remote && (
        <div className="col-span-2">
          <PanelBox
            title="GitHub（リモート）"
            note={
              view.remote.isLinked
                ? `${view.remote.slug}（originの先）`
                : `${view.remote.slug}（手元とは、まだつながっていません）`
            }
            icon={Cloud}
            isChanged={has("remote")}
            height="h-28 @2xl:h-32"
          >
            <Remote remote={view.remote} />
          </PanelBox>
        </div>
      )}
    </div>
  );
}

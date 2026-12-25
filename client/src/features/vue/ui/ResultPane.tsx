import { useId, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Link2,
  Loader2,
  PenLine,
  RotateCw,
} from "lucide-react";
import { SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import { formatHtml } from "../core/format-html";
import { VENDOR, VUE_PREVIEW_SANDBOX } from "../core/preview-html";
import { readablePath } from "../core/preview-state";
import type { ResultView } from "../core/types";
import { TAB_BUTTON, tabStateClass, useTabKeys } from "./FilePane";
import type { VuePreview } from "./useVuePreview";

const VIEWS: { id: ResultView; label: string }[] = [
  { id: "screen", label: "画面" },
  { id: "html", label: "HTML" },
  { id: "console", label: "コンソール" },
];

const ICON_BUTTON =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-foreground hover:bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-primary aria-disabled:cursor-not-allowed aria-disabled:opacity-50 disabled:opacity-40";

const OUTPUT =
  "absolute inset-0 overflow-auto bg-[#1e1e2e] p-3 font-mono text-xs leading-relaxed text-[#cdd6f4] focus:outline-2 focus:-outline-offset-2 focus:outline-[#89b4fa]";

/** 変換プログラムを読み込む間や、空欄が残っている間の表示 */
function Waiting({ preview }: { preview: VuePreview }) {
  const { status, retry, blank, state } = preview;
  if (status === "failed") {
    return (
      <div className="space-y-3 text-center">
        <p>
          コードを変換する道具を読み込めませんでした。通信がつながったら、読み直せます
        </p>
        <button type="button" onClick={retry} className={SECONDARY_BUTTON}>
          もう一度読み込む
        </button>
      </div>
    );
  }
  if (blank) {
    return (
      <p className="flex items-center gap-2">
        <PenLine size={16} aria-hidden="true" className="shrink-0" />
        空欄（___）をすべて書き換えると、ここに結果が出ます
      </p>
    );
  }
  if (state.problems.length > 0) {
    return (
      <p className="flex items-center gap-2">
        <PenLine size={16} aria-hidden="true" className="shrink-0" />
        下に出ている間違いを直すと、ここに結果が出ます
      </p>
    );
  }
  return (
    <p className="flex items-center gap-2">
      <Loader2
        size={16}
        aria-hidden="true"
        className="shrink-0 motion-safe:animate-spin"
      />
      {status === "ready"
        ? "書いたコードを動かしています"
        : `Vueを準備しています（はじめの1回だけ、${VENDOR.compiler.gzipKb}KBほど読み込みます）`}
    </p>
  );
}

/** 結果の側。画面・HTML・コンソールを切り替えて見る */
export default function ResultPane({
  preview,
  title,
  initialView = "screen",
  routed = false,
}: {
  preview: VuePreview;
  /** 読み上げで、どの枠かを伝える名前 */
  title: string;
  initialView?: ResultView;
  /** ルーターを使うコードか。動く前からURL欄を置き、動いたときに画面を下げない */
  routed?: boolean;
}) {
  const [view, setView] = useState<ResultView>(initialView);
  const id = useId();
  const { state, register, restart } = preview;
  const { shown, pending, route, logs, link } = state;
  const { tabs, onKeyDown } = useTabKeys(VIEWS.length, (i) =>
    setView(VIEWS[i].id),
  );
  const move = (direction: "back" | "forward") => {
    const frame = document.getElementById(`${id}-${shown?.id}`);
    if (frame instanceof HTMLIFrameElement) {
      frame.contentWindow?.postMessage({ vuePreviewCommand: direction }, "*");
    }
  };

  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-2 border-b border-border px-2">
        <div role="tablist" aria-label="結果の見方" className="flex flex-wrap gap-x-1">
          {VIEWS.map(({ id: key, label }, i) => (
            <button
              key={key}
              ref={(element) => {
                tabs.current[i] = element;
              }}
              type="button"
              role="tab"
              id={`${id}-view-${key}`}
              aria-selected={view === key}
              aria-controls={`${id}-result`}
              tabIndex={view === key ? 0 : -1}
              onClick={() => setView(key)}
              onKeyDown={(event) => onKeyDown(event, i)}
              className={`${TAB_BUTTON} ${tabStateClass(view === key)}`}
            >
              {label}
              {key === "console" && logs.length > 0 && `（${logs.length}）`}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={restart}
          disabled={!shown}
          aria-label="結果をはじめから動かす"
          title="結果をはじめから動かす"
          className={ICON_BUTTON}
        >
          <RotateCw size={16} aria-hidden="true" />
        </button>
      </div>
      {(route || routed) && (
        <div className="flex items-center border-b border-border bg-muted pr-3">
          <button
            type="button"
            onClick={() => move("back")}
            // 先頭まで戻ったときに、フォーカスの場所が失われないようにする
            aria-disabled={!route?.canBack}
            aria-label="前のページへ戻る"
            className={ICON_BUTTON}
          >
            <ArrowLeft size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => move("forward")}
            aria-disabled={!route?.canForward}
            aria-label="次のページへ進む"
            className={ICON_BUTTON}
          >
            <ArrowRight size={16} aria-hidden="true" />
          </button>
          <p className="min-w-0 flex-1 truncate rounded-md border border-border bg-background px-3 py-1.5 font-mono text-xs text-foreground">
            <span className="sr-only">いまのURL: </span>
            {route ? readablePath(route.path) : "—"}
          </p>
        </div>
      )}
      <div
        role="tabpanel"
        id={`${id}-result`}
        aria-labelledby={`${id}-view-${view}`}
        className="relative min-h-[260px] flex-1 bg-card"
      >
        {[shown, pending].map(
          (frame) =>
            frame && (
              <iframe
                key={frame.id}
                id={`${id}-${frame.id}`}
                ref={register(frame.id)}
                srcDoc={frame.html}
                sandbox={VUE_PREVIEW_SANDBOX}
                title={
                  frame === shown ? `結果: ${title}` : `準備中の結果: ${title}`
                }
                // 裏で立ち上げている枠は、場所を取らせず、読み上げとTabの対象からも外す
                aria-hidden={frame !== shown || view !== "screen" || undefined}
                tabIndex={frame === shown && view === "screen" ? undefined : -1}
                className={`absolute inset-0 block h-full w-full border-0 ${
                  frame === shown ? "" : "invisible"
                }`}
              />
            ),
        )}
        {view === "html" && (
          <pre
            tabIndex={0}
            role="region"
            aria-label="描かれたHTML"
            className={`${OUTPUT} whitespace-pre`}
          >
            {formatHtml(state.snapshot.html) || "まだ何も描かれていません"}
          </pre>
        )}
        {view === "console" && (
          <div
            tabIndex={0}
            role="log"
            aria-label="コンソールの出力"
            className={`${OUTPUT} space-y-1`}
          >
            {logs.length === 0 ? (
              <p className="text-[#a6adc8]">
                console.log()の結果が、ここに出ます
              </p>
            ) : (
              logs.map((entry) => (
                <p key={entry.id} className="whitespace-pre-wrap break-words">
                  {entry.level === "log" ? "" : `${entry.level}: `}
                  {entry.text}
                </p>
              ))
            )}
          </div>
        )}
        {!shown && view === "screen" && !pending && (
          <div className="absolute inset-0 flex items-center justify-center bg-card p-4 text-sm leading-relaxed text-muted-foreground">
            <Waiting preview={preview} />
          </div>
        )}
        {link && view === "screen" && (
          <p
            role="status"
            className="absolute inset-x-2 bottom-2 flex items-start gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground"
          >
            <Link2 size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
            <span className="min-w-0 break-all">
              リンク先は{link}（この枠の中では、移動しません）
            </span>
          </p>
        )}
      </div>
    </div>
  );
}

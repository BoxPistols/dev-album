import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Loader2, PenLine, RotateCw } from "lucide-react";
import { listUrls } from "../core/routes";
import type { LabState } from "../core/types";
import { CHIP, FIELD, ICON_BUTTON, PANE } from "./styles";
import type { Files, Lab } from "./useLab";

interface BrowserPaneProps {
  lab: Lab;
  files: Files;
  blank: boolean;
  onOpenUrl: (url: string) => void;
}

function statusLabel({ status, loading, visits }: LabState): string {
  if (loading) return "待っています";
  return visits.length === 0 ? "—" : String(status);
}

/** 小さなブラウザ。URL欄と、戻る・進む・再読み込み、画面 */
export default function BrowserPane({ lab, files, blank, onOpenUrl }: BrowserPaneProps) {
  const { host, state, act } = lab;
  const field = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(state.url);
  const urls = useMemo(() => listUrls(Object.keys(files)), [files]);
  useEffect(() => setText(state.url), [state.url]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onOpenUrl(text);
  };
  /** 値で変わるURLは、決まっている所まで書いておき、続きを書いてもらう */
  const pick = (pattern: string) => {
    const at = pattern.indexOf("[");
    if (at === -1) {
      onOpenUrl(pattern);
      return;
    }
    setText(pattern.slice(0, at));
    field.current?.focus();
  };

  const waiting = blank ? (
    <>
      <PenLine size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
      空欄（___）をすべて書き換えると、ここに画面が出ます
    </>
  ) : state.problems.some(({ warning }) => !warning) ? (
    <>
      <PenLine size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
      下に出ている間違いを直すと、ここに画面が出ます
    </>
  ) : (
    <>
      <Loader2 size={16} aria-hidden="true" className="mt-0.5 shrink-0 motion-safe:animate-spin" />
      動かす準備をしています
    </>
  );

  return (
    <section aria-label="小さなブラウザ" className={PANE}>
      <p className="truncate border-b border-border bg-muted px-3 py-2 text-xs text-foreground">
        <span className="text-muted-foreground">タブの題: </span>
        {state.title || "（まだ無い）"}
      </p>
      <form onSubmit={submit} className="flex items-center gap-0.5 border-b border-border bg-muted pr-2">
        <button
          type="button"
          aria-label="前の画面へ戻る"
          aria-disabled={!state.canGoBack}
          onClick={() => act((session) => session.back())}
          className={ICON_BUTTON}
        >
          <ArrowLeft size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="次の画面へ進む"
          aria-disabled={!state.canGoForward}
          onClick={() => act((session) => session.forward())}
          className={ICON_BUTTON}
        >
          <ArrowRight size={16} aria-hidden="true" />
        </button>
        <button type="button" aria-label="再読み込み" onClick={() => act((session) => session.reload())} className={ICON_BUTTON}>
          <RotateCw size={16} aria-hidden="true" />
        </button>
        <input
          ref={field}
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-label="URL（localhost:3000より後ろ）"
          enterKeyHint="go"
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          className={`${FIELD} h-9 flex-1 text-base sm:text-xs`}
        />
        <button type="submit" className={`${CHIP} ml-1 shrink-0 font-sans`}>
          開く
        </button>
      </form>
      <div className="relative h-[300px] bg-card">
        <p className="absolute inset-0 flex items-start gap-2 p-4 text-sm leading-relaxed text-muted-foreground">
          {state.visits.length === 0 && waiting}
        </p>
        <div ref={host} className="absolute inset-0" />
      </div>
      <div className="flex items-start gap-2 border-t border-border bg-muted px-3 py-2">
        <p className="shrink-0 pt-2 text-xs text-foreground">
          状態コード <strong className="inline-block min-w-[3ch] font-mono tabular-nums">{statusLabel(state)}</strong>
        </p>
        <ul aria-label="いま開けるURL" className="flex min-w-0 flex-1 flex-wrap justify-end gap-1.5">
          {urls.map((url) => (
            <li key={url}>
              <button
                type="button"
                onClick={() => pick(url)}
                aria-label={url.includes("[") ? `${url}（値を書いて開く）` : undefined}
                className={`${CHIP} break-all ${url.includes("[") ? "border-dashed" : ""}`}
              >
                {url}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

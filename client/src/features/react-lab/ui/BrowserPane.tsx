import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Loader2, PenLine, RotateCw } from "lucide-react";
import { CHIP, FIELD, ICON_BUTTON, PANE } from "@/features/nextjs/ui/styles";
import { moveText } from "../core/describe";
import { normalize } from "../core/session";
import { isEmptyScreen } from "../core/status";
import type { Lab } from "./useReactLab";

/** 小さなブラウザ。URL欄と、戻る・進む・再読み込み、画面 */
export default function BrowserPane({
  lab,
  blank,
  singlePage,
  isTall,
}: {
  lab: Lab;
  blank: boolean;
  singlePage: boolean;
  isTall: boolean;
}) {
  const { host, state, act } = lab;
  const [text, setText] = useState(state.url);
  useEffect(() => setText(state.url), [state.url]);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const url = normalize(text);
    setText(url);
    act((session) => session.open(url));
  };
  const reload = (
    <button type="button" aria-label="再読み込み" onClick={() => act((session) => session.reload())} className={ICON_BUTTON}>
      <RotateCw size={16} aria-hidden="true" />
    </button>
  );
  const stuck = blank || state.problems.some(({ warning }) => !warning);
  const Waiting = stuck ? PenLine : Loader2;

  return (
    <section aria-label="小さなブラウザ" className={PANE}>
      {singlePage ? (
        <div className="flex items-center justify-between border-b border-border bg-muted pl-3">
          <p className="text-xs font-bold text-foreground">画面</p>
          {reload}
        </div>
      ) : (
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
          {reload}
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            aria-label="URL（localhost:5173より後ろ）"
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
      )}
      <div className={`relative bg-card ${isTall ? "h-[480px]" : "h-[280px]"}`}>
        {state.html === "" && !isEmptyScreen(state) && (
          <p className="absolute inset-0 flex items-start gap-2 p-4 text-sm leading-relaxed text-muted-foreground">
            <Waiting size={16} aria-hidden="true" className={`mt-0.5 shrink-0 ${stuck ? "" : "motion-safe:animate-spin"}`} />
            {blank
              ? "空欄（___）をすべて書き換えると、ここに画面が出ます"
              : stuck
                ? "間違いを直すと、ここに画面が出ます"
                : "動かす準備をしています"}
          </p>
        )}
        <div ref={host} className="absolute inset-0" />
      </div>
      {!singlePage && (
        <p aria-live="polite" className="min-h-14 break-words border-t border-border bg-muted px-3 py-2 text-xs leading-relaxed text-foreground">
          {moveText(state)}
        </p>
      )}
    </section>
  );
}

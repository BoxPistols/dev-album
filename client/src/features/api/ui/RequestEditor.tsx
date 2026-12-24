import { useId, type FormEvent, type KeyboardEvent } from "react";
import { Repeat, Send, Wand2 } from "lucide-react";
import {
  CHOICE_ROW,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
} from "@/features/course/ui/buttons";
import { METHODS, sendsBody, type Method } from "../engine/http";
import type { BaseState, Lab } from "../engine/types";
import type { ApiConsoleApi } from "./useApiConsole";

const FIELD =
  "w-full rounded-lg border border-border bg-background px-3 font-mono text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:text-muted-foreground";

const isMethod = (value: string): value is Method =>
  METHODS.some((method) => method === value);

/** リクエストを書く欄と、送るボタン */
export default function RequestEditor<S extends BaseState>({
  lab,
  api,
}: {
  lab: Lab<S>;
  api: ApiConsoleApi<S>;
}) {
  const id = useId();
  const { draft } = api;
  const withBody = sendsBody(draft.method);
  // 本文を使わない演習では、欄を低くしておく。メソッドで高さを変えると、下の部品が動いてしまう
  const usesBody = lab.examples.some((e) => e.draft.body !== "");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    api.send();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      api.send();
    }
  };

  return (
    <form
      onSubmit={submit}
      onKeyDown={onKeyDown}
      aria-label={`リクエストを書く（${lab.title}）`}
      className="space-y-3 rounded-xl border border-border bg-card p-3"
    >
      <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2">
        <div>
          <label
            htmlFor={`${id}-method`}
            className="mb-1 block text-xs text-muted-foreground"
          >
            メソッド
          </label>
          <select
            id={`${id}-method`}
            value={draft.method}
            onChange={({ target }) => {
              if (isMethod(target.value)) api.edit({ method: target.value });
            }}
            className={`min-h-11 ${FIELD} px-2 font-bold`}
          >
            {METHODS.map((method) => (
              <option key={method}>{method}</option>
            ))}
          </select>
        </div>
        <div className="min-w-0">
          <label
            htmlFor={`${id}-target`}
            className="mb-1 block text-xs text-muted-foreground"
          >
            パス
          </label>
          <input
            id={`${id}-target`}
            value={draft.target}
            onChange={(event) => api.edit({ target: event.target.value })}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
            className={`min-h-11 ${FIELD}`}
          />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        宛先は<span className="font-mono">https://{lab.host}</span>
        （このページの中の模擬サーバー）
      </p>
      <div>
        <label
          htmlFor={`${id}-headers`}
          className="mb-1 block text-xs text-muted-foreground"
        >
          ヘッダー（1行に1つ、「名前: 値」）
        </label>
        <textarea
          id={`${id}-headers`}
          rows={3}
          value={draft.headers}
          onChange={(event) => api.edit({ headers: event.target.value })}
          spellCheck={false}
          autoCapitalize="off"
          className={`block py-2 leading-relaxed ${FIELD}`}
        />
      </div>
      <div>
        <label
          htmlFor={`${id}-body`}
          className="mb-1 block text-xs text-muted-foreground"
        >
          本文
          {!withBody && `（${draft.method}では送りません）`}
        </label>
        <textarea
          id={`${id}-body`}
          rows={usesBody ? 6 : 2}
          value={withBody ? draft.body : ""}
          disabled={!withBody}
          onChange={(event) => api.edit({ body: event.target.value })}
          spellCheck={false}
          autoCapitalize="off"
          className={`block py-2 leading-relaxed ${FIELD}`}
        />
      </div>

      {lab.tools && (
        <div className="flex flex-wrap gap-2">
          {lab.tools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => api.applyTool(tool)}
              className={SECONDARY_BUTTON}
            >
              <Wand2 size={14} aria-hidden="true" />
              {tool.label}
            </button>
          ))}
        </div>
      )}
      {lab.canLose && (
        <label className={CHOICE_ROW}>
          <input
            type="checkbox"
            checked={api.lose}
            onChange={(event) => api.setLose(event.target.checked)}
            className="h-4 w-4 accent-primary focus:outline-none"
          />
          次の返事を途中で失わせる
        </label>
      )}

      {api.error && (
        <p
          role="alert"
          className="text-sm font-bold text-red-700 dark:text-red-300"
        >
          {api.error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" className={`${PRIMARY_BUTTON} min-w-28`}>
          <Send size={15} aria-hidden="true" />
          送信
        </button>
        {lab.repeat && (
          <button
            type="button"
            onClick={() => api.send(lab.repeat)}
            className={SECONDARY_BUTTON}
          >
            <Repeat size={14} aria-hidden="true" />
            {lab.repeat}回続けて送る
          </button>
        )}
        <span className="hidden text-xs text-muted-foreground lg:inline">
          Ctrl（⌘）+Enterでも送れます
        </span>
      </div>
    </form>
  );
}

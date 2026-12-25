import { useEffect, useId, useMemo, useState } from "react";
import { ArrowRight, Code2, Crosshair, Link2, Send, User } from "lucide-react";
import { useTheme, isDarkTheme } from "@/contexts/ThemeContext";
import type { Actor, BrowserRequestInit, InputExample } from "../engine/types";
import type { ActorPage } from "@/hooks/useSecurityLab";
import { buildPageModel, type PageForm } from "./pageView";

interface LabBrowserProps {
  actor: Actor;
  page: ActorPage;
  busy: boolean;
  examples: InputExample[];
  onNavigate: (init: BrowserRequestInit) => void;
}

export const ACTOR_LABEL: Record<Actor, string> = {
  attacker: "攻撃者のブラウザ",
  victim: "被害者のブラウザ",
};

export function ActorIcon({
  actor,
  size = 16,
}: {
  actor: Actor;
  size?: number;
}) {
  return actor === "attacker" ? (
    <Crosshair size={size} aria-hidden="true" />
  ) : (
    <User size={size} aria-hidden="true" />
  );
}

const SUBMIT_HINT =
  "Ctrl+Enter（Macは⌘+Enter）でも送信できます。Enterだけでは送信しません（日本語入力の確定に使うため）";

function FormControls({
  form,
  source,
  index,
  busy,
  examples,
  onSubmit,
}: {
  form: PageForm;
  /** 表示中のページの応答。変わったら入力を初期値に戻す */
  source: unknown;
  index: number;
  busy: boolean;
  examples: InputExample[];
  onSubmit: (values: Record<string, string>) => void;
}) {
  const initial = useMemo(
    () => Object.fromEntries(form.fields.map((f) => [f.name, f.value])),
    [form],
  );
  const [values, setValues] = useState<Record<string, string>>(initial);
  // 値を初期に戻すのは、ページの応答が変わったときだけ（テーマの切り替えでは入力を残す）
  const [shownSource, setShownSource] = useState(source);
  if (shownSource !== source) {
    setShownSource(source);
    setValues(initial);
  }
  const idPrefix = useId();
  const usable = examples.filter((e) =>
    form.fields.some((f) => f.name === e.field),
  );

  const submit = () => {
    if (!busy) onSubmit(values);
  };
  return (
    <form
      className="rounded-lg border border-border bg-card p-3 space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      aria-label={`ページ内のフォーム ${index + 1}`}
    >
      <p className="text-xs text-muted-foreground font-mono break-all">
        {form.method} {form.action}
      </p>
      {form.fields.map((field) => {
        const id = `${idPrefix}-${field.name}`;
        const hidden = field.type === "hidden";
        const common = {
          id,
          value: values[field.name] ?? "",
          readOnly: hidden,
          autoComplete: "off",
          spellCheck: false,
          onChange: (event: { target: { value: string } }) =>
            setValues((v) => ({ ...v, [field.name]: event.target.value })),
          onKeyDown: (event: React.KeyboardEvent) => {
            if (
              event.key === "Enter" &&
              (event.metaKey || event.ctrlKey) &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              submit();
            } else if (event.key === "Enter" && !field.multiline) {
              // Enterだけでは送らない。日本語入力の変換確定と区別できないため
              event.preventDefault();
            }
          },
          className:
            "w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-sm font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-ring read-only:bg-muted read-only:text-muted-foreground",
        };
        return (
          <div key={field.name} className="space-y-1">
            <label
              htmlFor={id}
              className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground"
            >
              <span className="font-medium text-foreground">
                {field.label || field.name}
              </span>
              <code className="text-xs">name={field.name}</code>
              {hidden && (
                <span className="text-xs">（hidden・画面には出ない値）</span>
              )}
            </label>
            {field.multiline ? (
              <textarea {...common} rows={3} />
            ) : (
              <input
                {...common}
                type={field.type === "password" ? "password" : "text"}
              />
            )}
          </div>
        );
      })}
      {usable.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs text-muted-foreground">
            入力例（押すと欄に入る。送信は自分で）
          </p>
          <div className="flex flex-wrap gap-1.5">
            {usable.map((example) => (
              <button
                key={example.label}
                type="button"
                title={example.note}
                onClick={() =>
                  setValues((v) => ({ ...v, [example.field]: example.value }))
                }
                className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground hover:border-primary transition-colors duration-150"
              >
                <Code2 size={12} aria-hidden="true" />
                {example.label}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="flex items-center gap-3 flex-wrap">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60"
        >
          <Send size={14} aria-hidden="true" />
          {form.submitLabel}
        </button>
        <span className="text-xs text-muted-foreground">{SUBMIT_HINT}</span>
      </div>
    </form>
  );
}

export default function LabBrowser({
  actor,
  page,
  busy,
  examples,
  onNavigate,
}: LabBrowserProps) {
  const { theme } = useTheme();
  const dark = isDarkTheme(theme);
  const model = useMemo(
    () => buildPageModel(page.url, page.response, dark),
    [page, dark],
  );
  const addressId = useId();
  const [address, setAddress] = useState(page.url);
  useEffect(() => setAddress(page.url), [page.url]);

  const go = () => {
    if (address.trim()) onNavigate({ url: address.trim(), initiator: null });
  };

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-border bg-muted px-3 py-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground shrink-0">
            <ActorIcon actor={actor} size={14} />
            {ACTOR_LABEL[actor]}
          </span>
          <label htmlFor={addressId} className="sr-only">
            アドレスバー（Ctrl+Enter、Macは⌘+Enterで移動）
          </label>
          <input
            id={addressId}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              // Enterだけでは移動しない。日本語入力の変換確定と区別できないため
              e.preventDefault();
              if (
                (e.metaKey || e.ctrlKey) &&
                !e.nativeEvent.isComposing &&
                !busy
              )
                go();
            }}
            spellCheck={false}
            autoComplete="off"
            className="min-w-0 flex-1 rounded-md border border-border bg-background px-2 py-1 text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            type="button"
            onClick={go}
            disabled={busy}
            aria-label="このURLを開く"
            className="rounded-md border border-border bg-background p-1.5 text-foreground hover:border-primary disabled:opacity-60"
          >
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
        <iframe
          title={`${ACTOR_LABEL[actor]}に表示されたページ`}
          sandbox=""
          srcDoc={model.srcdoc}
          className="block w-full h-72 bg-background"
        />
        <p className="border-t border-border px-3 py-1.5 text-xs text-muted-foreground">
          枠の中は表示のみです。入力と送信は下のフォーム、移動はリンクのボタンかアドレスバー（Ctrl+Enter、Macは⌘+Enter）で行います
        </p>
        {model.scriptable.length > 0 && (
          <div className="border-t border-border bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-800 dark:text-red-200 space-y-1">
            <p className="font-semibold">
              このページには、ブラウザがスクリプトとして実行する要素が
              {model.scriptable.length}
              件あります（演習の枠の中では実行しません）
            </p>
            <ul className="space-y-0.5 font-mono break-all">
              {model.scriptable.slice(0, 4).map((finding, i) => (
                <li key={i}>{finding.snippet}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {model.links.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Link2 size={12} aria-hidden="true" />
            ページ内のリンク
          </span>
          {model.links.map((link) => (
            <button
              key={link.href}
              type="button"
              disabled={busy}
              onClick={() => onNavigate({ url: link.href })}
              title={link.href}
              className="rounded-md border border-border bg-card px-2 py-1 text-xs text-foreground hover:border-primary disabled:opacity-60"
            >
              {link.text}
            </button>
          ))}
        </div>
      )}

      {model.forms.map((form, index) => (
        <FormControls
          key={`${page.url}-${index}`}
          form={form}
          source={page.response}
          index={index}
          busy={busy}
          examples={examples}
          onSubmit={(values) =>
            onNavigate(
              form.method === "GET"
                ? {
                    url: (() => {
                      const target = new URL(form.action);
                      target.search = new URLSearchParams(values).toString();
                      return target.href;
                    })(),
                  }
                : { url: form.action, method: form.method, body: values },
            )
          }
        />
      ))}
    </div>
  );
}

import { useMemo, useState, type ReactNode } from "react";
import { Monitor, Server } from "lucide-react";
import { formatMs, serverOnlyFiles } from "../core/log-text";
import { readableHtml, textInHtml } from "../core/html-text";
import type { LabState } from "../core/types";
import { CHIP } from "./styles";

const encoder = new TextEncoder();
const sizeOf = (text: string) => `${(encoder.encode(text).length / 1024).toFixed(1)}KB`;

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-1.5 px-3 py-2.5">
      <h4 className="text-xs font-bold text-foreground">{title}</h4>
      {children}
    </section>
  );
}

const NOTE = "text-xs leading-relaxed text-muted-foreground";

function HtmlView({ state: { delivered } }: { state: LabState }) {
  const [asText, setAsText] = useState(true);
  const { html } = delivered;
  const parts = useMemo(
    () => html.map(({ at, text }, i) => ({ i, at, body: asText ? textInHtml(text) : readableHtml(text) })).filter(({ body }) => body),
    [html, asText],
  );
  return (
    <Part title="最初に届いたHTML">
      <p className={NOTE}>ブラウザのJavaScriptが動く前に、もう届いていた中身です</p>
      <div className="flex gap-1.5">
        {[true, false].map((mode) => (
          <button
            key={String(mode)}
            type="button"
            aria-pressed={asText === mode}
            onClick={() => setAsText(mode)}
            className={`${CHIP} font-sans aria-pressed:border-primary aria-pressed:font-bold`}
          >
            {mode ? "文字だけ" : "タグも見る"}
          </button>
        ))}
      </div>
      {parts.length === 0 && (
        <p className={NOTE}>{html.length === 0 ? "まだ届いていません" : "届いたHTMLに、表示する文字はありません"}</p>
      )}
      {parts.map(({ i, at, body }) => (
        <div key={i}>
          <p className="text-xs text-foreground">
            {i === 0 ? "はじめ" : "続き"}: 開いてから{formatMs(at)}後
          </p>
          <pre className="mt-0.5 overflow-x-auto whitespace-pre-wrap break-words rounded-md bg-muted p-2 font-mono text-xs leading-relaxed text-foreground">
            {body}
          </pre>
        </div>
      ))}
    </Part>
  );
}

/** ブラウザに届いたファイルと、最初のHTML */
export default function DeliveredPanel({ state }: { state: LabState }) {
  const { delivered, files, cookies, browserLog } = state;
  const stayed = serverOnlyFiles(state);
  const names = Object.keys(cookies);
  return (
    <div className="divide-y divide-border">
      <Part title="届いたコード（'use client'の部品と、それが読み込むファイル）">
        {delivered.clientFiles.length === 0 ? (
          <p className={NOTE}>この画面のために届いたコードはありません</p>
        ) : (
          <ul className="space-y-1">
            {delivered.clientFiles.map((file) => (
              <li key={file} className="flex items-start gap-1.5 text-xs text-foreground">
                <Monitor size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
                <span className="min-w-0 break-all font-mono">{file}</span>
                <span className="ml-auto shrink-0 tabular-nums">
                  {sizeOf(files[file] ?? "")}
                  {delivered.browserRuns[file] ? "・ブラウザで動いた" : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
        {delivered.hydratedAt !== undefined && delivered.clientFiles.length > 0 && (
          <p className={NOTE}>ボタンなどが反応し始めた: 開いてから{formatMs(delivered.hydratedAt)}後</p>
        )}
      </Part>
      <Part title="サーバーだけで動いた部品（コードは届いていません）">
        {stayed.length === 0 ? (
          <p className={NOTE}>まだありません</p>
        ) : (
          <ul className="space-y-1">
            {stayed.map((file) => (
              <li key={file} className="flex items-start gap-1.5 text-xs text-foreground">
                <Server size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
                <span className="min-w-0 break-all font-mono">{file}</span>
              </li>
            ))}
          </ul>
        )}
      </Part>
      <HtmlView state={state} />
      {names.length > 0 && (
        <Part title="ブラウザが持っているCookie">
          <ul className="space-y-1 font-mono text-xs text-foreground">
            {names.map((name) => (
              <li key={name} className="break-all">
                {name}={cookies[name]}
              </li>
            ))}
          </ul>
        </Part>
      )}
      {browserLog.length > 0 && (
        <Part title="ブラウザのコンソールと通信">
          <ul className="space-y-1 font-mono text-xs text-foreground">
            {browserLog.slice(-20).map((entry, i) => (
              <li key={i} className="break-all">
                {entry.kind === "fetch" && "fetch: "}
                {entry.text}
              </li>
            ))}
          </ul>
        </Part>
      )}
    </div>
  );
}

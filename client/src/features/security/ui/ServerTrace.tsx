import {
  AlertTriangle,
  CheckCircle2,
  Database,
  FileText,
  Globe,
  KeyRound,
  MessageSquare,
  Terminal,
} from "lucide-react";
import type { SqlAnalysis } from "../engine/miniSql";
import type { NetworkEntry, TraceEvent } from "../engine/types";

const BAD =
  "inline-flex items-center gap-1 rounded-md bg-red-50 dark:bg-red-950/40 px-2 py-0.5 text-xs font-medium text-red-800 dark:text-red-200";
const GOOD =
  "inline-flex items-center gap-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:text-emerald-200";

function Verdict({
  bad,
  children,
}: {
  bad: boolean;
  children: React.ReactNode;
}) {
  return (
    <span className={bad ? BAD : GOOD}>
      {bad ? (
        <AlertTriangle size={12} aria-hidden="true" />
      ) : (
        <CheckCircle2 size={12} aria-hidden="true" />
      )}
      {children}
    </span>
  );
}

/** SQL文を、利用者の入力が入った範囲に下線を引いて出す */
function SqlText({ sql, analysis }: { sql: string; analysis: SqlAnalysis }) {
  const parts: { text: string; tainted: boolean }[] = [];
  let cursor = 0;
  for (const span of analysis.spans) {
    if (span.start < cursor) continue;
    if (span.start > cursor)
      parts.push({ text: sql.slice(cursor, span.start), tainted: false });
    parts.push({ text: sql.slice(span.start, span.end), tainted: true });
    cursor = span.end;
  }
  if (cursor < sql.length)
    parts.push({ text: sql.slice(cursor), tainted: false });
  return (
    <pre className="whitespace-pre-wrap break-all rounded-md border border-border bg-muted p-2 text-xs font-mono text-foreground">
      {parts.map((part, i) =>
        part.tainted ? (
          <mark
            key={i}
            className="bg-amber-100 dark:bg-amber-900/50 text-foreground underline decoration-2 decoration-amber-600 underline-offset-2"
          >
            {part.text}
          </mark>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </pre>
  );
}

function Rows({
  columns,
  rows,
}: {
  columns: string[];
  rows: Record<string, unknown>[];
}) {
  if (columns.length === 0) return null;
  return (
    <div className="overflow-x-auto">
      <table className="text-xs border-collapse">
        <thead>
          <tr>
            {columns.map((c) => (
              <th
                key={c}
                className="border border-border bg-muted px-2 py-1 text-left font-medium text-foreground"
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, 8).map((row, i) => (
            <tr key={i}>
              {columns.map((c) => (
                <td
                  key={c}
                  className="border border-border px-2 py-1 font-mono text-foreground"
                >
                  {row[c] === null ? "NULL" : String(row[c])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > 8 && (
        <p className="text-xs text-muted-foreground mt-1">
          ほか{rows.length - 8}行
        </p>
      )}
    </div>
  );
}

function EventView({ event }: { event: TraceEvent }) {
  const head =
    "flex items-center gap-2 flex-wrap text-xs font-medium text-foreground";
  switch (event.kind) {
    case "sql":
      return (
        <div className="space-y-2">
          <div className={head}>
            <Database size={14} aria-hidden="true" />
            データベースへの問い合わせ
            {event.analysis.spans.length > 0 && (
              <Verdict bad={event.analysis.injected}>
                {event.analysis.injected
                  ? "入力がSQLの構文になった"
                  : "入力は値のまま"}
              </Verdict>
            )}
            {event.params.length > 0 && (
              <Verdict bad={false}>値は ? で別に渡した</Verdict>
            )}
          </div>
          <SqlText sql={event.sql} analysis={event.analysis} />
          {event.params.length > 0 && (
            <p className="text-xs text-muted-foreground font-mono break-all">
              渡した値: {event.params.map((p) => JSON.stringify(p)).join(", ")}
            </p>
          )}
          {event.error ? (
            <p className="text-xs text-red-800 dark:text-red-200 font-mono">
              {event.error}
            </p>
          ) : (
            <>
              <p className="text-xs text-muted-foreground">
                {event.columns && event.columns.length > 0
                  ? `${event.rowCount ?? event.rows?.length ?? 0}行が返った`
                  : `${event.changes ?? 0}行を変更した`}
              </p>
              <Rows columns={event.columns ?? []} rows={event.rows ?? []} />
            </>
          )}
        </div>
      );
    case "exec":
      return (
        <div className="space-y-2">
          <div className={head}>
            <Terminal size={14} aria-hidden="true" />
            {event.mode === "shell"
              ? "シェルを通して実行"
              : "シェルを通さずに実行（execFile）"}
            <Verdict bad={event.commands.length > 1}>
              {event.commands.length}個のコマンドとして実行された
            </Verdict>
          </div>
          <pre className="whitespace-pre-wrap break-all rounded-md border border-border bg-muted p-2 text-xs font-mono text-foreground">
            {event.command}
          </pre>
          <ol className="space-y-1">
            {event.commands.map((command, i) => (
              <li key={i} className="flex flex-wrap items-center gap-1 text-xs">
                <span className="text-muted-foreground">{i + 1}.</span>
                {command.argv.map((arg, j) => (
                  <code
                    key={j}
                    className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-foreground"
                  >
                    {arg}
                  </code>
                ))}
                {command.substituted && (
                  <span className="text-muted-foreground">
                    （$( ) の中で実行）
                  </span>
                )}
              </li>
            ))}
          </ol>
          {(event.stdout || event.stderr) && (
            <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all rounded-md border border-border bg-background p-2 text-xs font-mono text-foreground">
              {event.stdout}
              {event.stderr}
            </pre>
          )}
        </div>
      );
    case "fs":
      return (
        <div className="space-y-1">
          <div className={head}>
            <FileText size={14} aria-hidden="true" />
            ファイルの
            {event.op === "read"
              ? "読み込み"
              : event.op === "write"
                ? "書き込み"
                : event.op === "list"
                  ? "一覧"
                  : "削除"}
            <Verdict
              bad={!event.resolved.startsWith("/app/public") && event.ok}
            >
              {event.ok ? "成功" : "失敗"}
            </Verdict>
          </div>
          <p className="text-xs font-mono text-foreground break-all">
            指定: {event.requested}
          </p>
          <p className="text-xs font-mono text-foreground break-all">
            実際のパス: <strong>{event.resolved}</strong>
          </p>
          {event.error && (
            <p className="text-xs text-muted-foreground">{event.error}</p>
          )}
        </div>
      );
    case "http":
      return (
        <div className="space-y-1">
          <div className={head}>
            <Globe size={14} aria-hidden="true" />
            サーバーから外への通信
            <Verdict bad={event.internal}>
              {event.internal ? "内部ネットワークの宛先" : "外部の宛先"}
            </Verdict>
          </div>
          <p className="text-xs font-mono text-foreground break-all">
            {event.url}
          </p>
          <p className="text-xs text-muted-foreground">
            名前解決: {event.host} → {event.ip ?? "解決できない"}
            {event.status !== undefined && ` ／ 応答 ${event.status}`}
            {event.error && ` ／ ${event.error}`}
          </p>
        </div>
      );
    case "session":
      return (
        <div className={head}>
          <KeyRound size={14} aria-hidden="true" />
          セッションを
          {event.action === "create"
            ? "新しく作った"
            : event.action === "load"
              ? "読み込んだ"
              : event.action === "regenerate"
                ? "作り直した（IDを変えた）"
                : "破棄した"}
          <code className="font-mono text-muted-foreground">
            {event.id.slice(0, 12)}…
          </code>
        </div>
      );
    case "log":
      return (
        <div className={head}>
          <MessageSquare size={14} aria-hidden="true" />
          <span className="font-mono font-normal break-all">
            {event.message}
          </span>
        </div>
      );
    case "error":
      return (
        <div className={head}>
          <AlertTriangle size={14} aria-hidden="true" />
          <span className="text-red-800 dark:text-red-200 font-mono font-normal break-all">
            例外: {event.message}
          </span>
        </div>
      );
  }
}

export default function ServerTrace({ entry }: { entry: NetworkEntry | null }) {
  if (!entry) {
    return (
      <p className="text-sm text-muted-foreground">
        まだリクエストを送っていません。
      </p>
    );
  }
  const url = new URL(entry.request.url);
  return (
    <div className="space-y-3">
      <p className="text-xs font-mono text-foreground break-all">
        <strong>{entry.request.method}</strong> {url.host}
        {url.pathname}
        {url.search} →{" "}
        {entry.response.status === 0 ? "接続できず" : entry.response.status}
      </p>
      {entry.trace.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          このリクエストでは、データベース・ファイル・コマンド・外部への通信は使われていません。
        </p>
      ) : (
        <ol className="space-y-3">
          {entry.trace.map((event, i) => (
            <li key={i} className="rounded-lg border border-border bg-card p-3">
              <EventView event={event} />
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

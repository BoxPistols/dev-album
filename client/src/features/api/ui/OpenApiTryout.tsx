import { useId, useMemo, useState } from "react";
import {
  ChevronDown,
  CheckCircle2,
  Lock,
  LockOpen,
  Play,
  RotateCcw,
  XCircle,
} from "lucide-react";
import LabFrame from "@/features/course/ui/LabFrame";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import { responseParts, statusText, toCurl } from "../engine/http";
import { exchangesOf } from "../engine/session";
import type { Exchange } from "../engine/types";
import type { UsersState } from "../labs/users";
import {
  BACKENDS,
  TOKEN,
  TRYOUT_DOCUMENT,
  TRYOUT_MISSIONS,
  execute,
  readTryout,
  startSessions,
  type Host,
  type OperationForm,
  type TryoutView,
} from "../openapi/tryout";
import AchievedNote from "./AchievedNote";
import CodeArea from "./CodeArea";
import MessageView from "./MessageView";
import Missions from "./Missions";
import ServerData from "./ServerData";
import { useAchievements } from "./useAchievements";

const INPUT =
  "min-h-11 w-full rounded-lg border border-border bg-background px-3 font-mono text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60";

type Result = Exchange<UsersState>;

function Operation({
  operation,
  open,
  onToggle,
  onExecute,
  result,
  error,
}: {
  operation: OperationForm;
  open: boolean;
  onToggle: () => void;
  onExecute: (values: Record<string, string>, body: string) => void;
  result?: Result;
  error?: string;
}) {
  const id = useId();
  const [trying, setTrying] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [body, setBody] = useState<string | null>(null);
  // 書き換えていない欄は、文書のexampleに合わせて変わる
  const filled = Object.fromEntries(
    operation.fields.map((f) => [f.name, values[f.name] ?? f.example]),
  );
  const currentBody = body ?? operation.body ?? "";
  const ok = result && result.response.status < 400;
  const Mark = ok ? CheckCircle2 : XCircle;

  return (
    <li className="rounded-xl border border-border bg-card">
      <h5>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={onToggle}
          className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span className="w-16 shrink-0 rounded-md bg-primary/10 px-1 py-0.5 text-center font-mono text-xs font-bold text-primary">
            {operation.method}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-mono text-xs font-bold [overflow-wrap:anywhere]">
              {operation.path}
            </span>
            <span className="block text-xs text-muted-foreground">
              {operation.summary}
            </span>
          </span>
          {operation.secured && (
            <Lock size={14} role="img" aria-label="認証が要る" />
          )}
          <ChevronDown
            size={16}
            aria-hidden="true"
            className={`shrink-0 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
          />
        </button>
      </h5>
      <div id={id} hidden={!open} className="space-y-3 px-3 pb-3">
        <button
          type="button"
          aria-pressed={trying}
          onClick={() => setTrying((v) => !v)}
          className={SECONDARY_BUTTON}
        >
          {trying ? "Cancel" : "Try it out"}
        </button>
        {operation.fields.map((field) => (
          <div key={`${field.place}-${field.name}`}>
            <label
              htmlFor={`${id}-${field.name}`}
              className="mb-1 block text-xs text-foreground"
            >
              <span className="font-mono font-bold">{field.name}</span>
              <span className="text-muted-foreground">
                （{field.place}・{field.type}
                {field.required ? "・必須" : ""}）
              </span>
            </label>
            <input
              id={`${id}-${field.name}`}
              value={filled[field.name]}
              disabled={!trying}
              onChange={(event) =>
                setValues({ ...values, [field.name]: event.target.value })
              }
              spellCheck={false}
              autoComplete="off"
              className={INPUT}
            />
          </div>
        ))}
        {operation.body !== null && (
          <div>
            <label
              htmlFor={`${id}-body`}
              className="mb-1 block text-xs text-foreground"
            >
              Request body
            </label>
            <textarea
              id={`${id}-body`}
              rows={5}
              value={currentBody}
              disabled={!trying}
              onChange={(event) => setBody(event.target.value)}
              spellCheck={false}
              className={`${INPUT} block py-2`}
            />
          </div>
        )}
        {trying && (
          <button
            type="button"
            onClick={() => onExecute(filled, currentBody)}
            className={PRIMARY_BUTTON}
          >
            <Play size={14} aria-hidden="true" />
            Execute
          </button>
        )}
        {error && (
          <p
            role="alert"
            className="text-sm font-bold text-red-700 dark:text-red-300"
          >
            {error}
          </p>
        )}
        {result && (
          <div className="space-y-2">
            <p
              className={`flex items-center gap-1.5 text-sm font-bold ${
                ok
                  ? "text-emerald-700 dark:text-emerald-300"
                  : "text-red-700 dark:text-red-300"
              }`}
            >
              <Mark size={16} aria-hidden="true" />
              {statusText(result.response.status)}
            </p>
            <div
              role="region"
              aria-label="実行した結果"
              tabIndex={0}
              className="h-64 space-y-3 overflow-auto rounded-lg border border-border bg-background p-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <MessageView
                firstLine="状態行"
                parts={responseParts(result.response)}
              />
              <div>
                <p className="text-xs text-muted-foreground">Curl</p>
                <pre className="mt-1 font-mono text-xs leading-relaxed whitespace-pre-wrap text-foreground [overflow-wrap:anywhere]">
                  {toCurl(result.request)}
                </pre>
              </div>
            </div>
          </div>
        )}
        <div>
          <p className="text-xs text-muted-foreground">Responses</p>
          <ul className="mt-1 text-xs text-foreground">
            {operation.responses.map(({ code, description }) => (
              <li key={code}>
                <span className="font-mono font-bold">{code}</span>{" "}
                {description}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </li>
  );
}

const firstView = (): TryoutView => {
  const reading = readTryout(TRYOUT_DOCUMENT);
  return reading.ok ? reading.view : { title: "", servers: [], operations: [] };
};

const summaries = ({ operations }: TryoutView) =>
  operations.map((o) => `${o.key} ${o.summary}`).join("\n");

const HOSTS = Object.keys(BACKENDS) as Host[];

/** OpenAPIの文書から作った、試し打ちの画面。文書を書き換えると画面も変わる */
export default function OpenApiTryout() {
  const id = useId();
  const [source, setSource] = useState(TRYOUT_DOCUMENT);
  // 書いている途中で読めなくなっても、最後に読めた画面を出し続ける
  const [view, setView] = useState(firstView);
  const [sessions, setSessions] = useState(startSessions);
  const [server, setServer] = useState(view.servers[0]?.url ?? "");
  const [token, setToken] = useState("");
  const [authorized, setAuthorized] = useState("");
  const [open, setOpen] = useState("");
  const [results, setResults] = useState<Record<string, Result>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [spoken, setSpoken] = useState("");
  // 戻すと増える番号。操作の欄に書いた値も、一緒にはじめへ戻す
  const [round, setRound] = useState(0);
  const { achieved, latest, add } = useAchievements("openapi-tryout");
  const reading = useMemo(() => readTryout(source), [source]);
  const picked = view.servers.some((s) => s.url === server)
    ? server
    : (view.servers[0]?.url ?? "");

  const edit = (next: string) => {
    setSource(next);
    const read = readTryout(next);
    if (!read.ok) return;
    setView(read.view);
    if (
      read.view.operations.length === firstView().operations.length &&
      summaries(read.view) !== summaries(firstView())
    ) {
      add(["edit"]);
    }
  };

  const run = (
    operation: OperationForm,
    values: Record<string, string>,
    body: string,
  ) => {
    const done = execute(sessions, {
      server: picked,
      operation,
      values,
      body,
      token: authorized,
    });
    setErrors({ ...errors, [operation.key]: done.ok ? "" : done.error });
    if (!done.ok) return;
    setSessions(done.sessions);
    const result = exchangesOf(done.sessions[done.host].entries).at(-1);
    if (!result) return;
    setResults({ ...results, [operation.key]: result });
    setSpoken(
      `#${result.id} ${operation.method} ${operation.path}の結果は${statusText(result.response.status)}。${result.note}`,
    );
    const { status } = result.response;
    const all = HOSTS.flatMap((h) => exchangesOf(done.sessions[h].entries));
    const refused = all.some(
      (e) => e.request.method === "POST" && e.response.status === 401,
    );
    add([
      ...(operation.method === "GET" && status === 200 ? ["get"] : []),
      ...(operation.method === "POST" && status === 201 && refused
        ? ["authorize"]
        : []),
      ...(operation.method === "DELETE" &&
      status === 204 &&
      done.host === "staging.example.com"
        ? ["staging"]
        : []),
    ]);
  };

  const problem = !reading.ok
    ? `${reading.line}行目: ${reading.reason}。画面は、最後に読めた文書のままです`
    : reading.findings.length > 0
      ? `${reading.findings[0].line}行目: ${reading.findings[0].message}`
      : "";

  return (
    <LabFrame
      title="仕様書から作られた画面で、APIを呼ぶ"
      hint="右のYAML（狭い画面では下）から作った画面です。Swagger UIと同じ言葉のボタンで、操作を開いて実行します。"
    >
      <Missions missions={TRYOUT_MISSIONS} achieved={achieved} />
      <div className="grid items-start gap-3 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <h4 className="text-sm font-bold text-foreground">
            {view.title || "（titleが無い）"}
          </h4>
          <div>
            <label
              htmlFor={`${id}-server`}
              className="mb-1 block text-xs text-muted-foreground"
            >
              Servers（送信先）
            </label>
            <select
              id={`${id}-server`}
              value={picked}
              onChange={(event) => setServer(event.target.value)}
              className={INPUT}
            >
              {view.servers.map((s) => (
                <option key={s.url} value={s.url}>
                  {s.description ? `${s.description} - ${s.url}` : s.url}
                </option>
              ))}
            </select>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setAuthorized(authorized ? "" : token.trim());
              if (authorized) setToken("");
            }}
          >
            <label
              htmlFor={`${id}-token`}
              className="mb-1 block text-xs text-muted-foreground"
            >
              bearerAuth（練習用のトークンは{TOKEN}）
            </label>
            <div className="flex gap-2">
              <input
                id={`${id}-token`}
                value={token}
                disabled={authorized !== ""}
                onChange={(event) => setToken(event.target.value)}
                spellCheck={false}
                autoComplete="off"
                className={`${INPUT} min-w-0`}
              />
              <button type="submit" className={`${SECONDARY_BUTTON} shrink-0`}>
                {authorized ? (
                  <Lock size={14} aria-hidden="true" />
                ) : (
                  <LockOpen size={14} aria-hidden="true" />
                )}
                {authorized ? "Logout" : "Authorize"}
              </button>
            </div>
          </form>
          <ul className="space-y-2">
            {view.operations.map((operation) => (
              <Operation
                key={`${round} ${operation.key}`}
                operation={operation}
                open={open === operation.key}
                onToggle={() =>
                  setOpen(open === operation.key ? "" : operation.key)
                }
                onExecute={(values, body) => run(operation, values, body)}
                result={results[operation.key]}
                error={errors[operation.key]}
              />
            ))}
          </ul>
          <p role="status" className="sr-only">
            {spoken}
          </p>
          <AchievedNote missions={TRYOUT_MISSIONS} latest={latest} />
        </div>
        <div className="min-w-0 space-y-2">
          <CodeArea
            label="もとの文書（openapi.yaml）"
            value={source}
            onChange={edit}
            marked={
              reading.ok ? reading.findings.map((f) => f.line) : [reading.line]
            }
            heightClass="h-80 lg:h-[32rem]"
          />
          <p
            role="status"
            className="min-h-10 text-xs leading-relaxed text-red-700 dark:text-red-300"
          >
            {problem}
          </p>
        </div>
      </div>
      <div className="grid items-start gap-3 lg:grid-cols-2">
        {HOSTS.map((host) => {
          const { state, entries } = sessions[host];
          const [after] = BACKENDS[host].tables(state, entries);
          const last = entries.at(-1);
          const [before] = BACKENDS[host].tables(last?.before ?? state, []);
          return <ServerData key={host} before={before} after={after} />;
        })}
      </div>
      <button
        type="button"
        onClick={() => {
          setSource(TRYOUT_DOCUMENT);
          setView(firstView());
          setSessions(startSessions());
          setResults({});
          setErrors({});
          setSpoken("");
          setRound(round + 1);
        }}
        className={SECONDARY_BUTTON}
      >
        <RotateCcw size={14} aria-hidden="true" />
        文書とデータをはじめに戻す
      </button>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Swagger
        UIそのものではなく、使い方を試すために作った小さな画面です。本物のExecuteは、Serversに書かれた実在のサーバーへ送ります。この画面の本番と検証用は、どちらもこのページの中だけにあり、外部には送りません。
      </p>
    </LabFrame>
  );
}

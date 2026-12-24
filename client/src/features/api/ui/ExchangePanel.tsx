import { useState } from "react";
import {
  CheckCircle2,
  CircleSlash,
  CornerDownRight,
  Inbox,
  XCircle,
} from "lucide-react";
import {
  byteLength,
  requestParts,
  responseParts,
  statusMeaning,
  statusText,
  toCurl,
} from "../engine/http";
import { exchangesOf } from "../engine/session";
import type { BaseState, Exchange, Lab } from "../engine/types";
import DiffView from "./DiffView";
import MessageView from "./MessageView";
import Tabs from "./Tabs";
import type { ApiConsoleApi } from "./useApiConsole";

type View = "response" | "request" | "diff";

const VIEWS = [
  { id: "response", label: "レスポンス" },
  { id: "request", label: "リクエスト" },
  { id: "diff", label: "前との違い" },
] as const;

const OK = "text-emerald-700 dark:text-emerald-300";
const NG = "text-red-700 dark:text-red-300";
const NOTE = "text-amber-700 dark:text-amber-300";

function look({ lost, response }: Exchange<BaseState>) {
  if (lost) return { icon: CircleSlash, style: NOTE };
  if (response.status < 300) return { icon: CheckCircle2, style: OK };
  if (response.status < 400) return { icon: CornerDownRight, style: NOTE };
  return { icon: XCircle, style: NG };
}

function Headline<S extends BaseState>({
  exchange,
  hideNote,
}: {
  exchange: Exchange<S>;
  hideNote?: boolean;
}) {
  const { icon: Icon, style } = look(exchange);
  const { lost, response, note, id } = exchange;
  const size = byteLength(response.body);
  return (
    <>
      <p className={`flex items-start gap-1.5 text-base font-bold ${style}`}>
        <Icon size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
        <span>
          <span className="sr-only">{`#${id}の結果 `}</span>
          {lost ? "返事が届かなかった" : statusText(response.status)}
        </span>
      </p>
      <p className="text-xs text-muted-foreground">
        {lost
          ? "送った側には、サーバーが処理したかどうかが分からない"
          : `${statusMeaning(response.status)}。本文は${size === 0 ? "無い" : `${size}バイト`}`}
      </p>
      <p className="text-sm text-foreground">
        <span className="text-xs text-muted-foreground">サーバーの中: </span>
        {hideNote ? "この演習では伏せています。返事から読み取ります" : note}
      </p>
    </>
  );
}

/** 返ってきたものを見る所。結果の見出しと、生のメッセージのタブ */
export default function ExchangePanel<S extends BaseState>({
  lab,
  api,
}: {
  lab: Lab<S>;
  api: ApiConsoleApi<S>;
}) {
  const [view, setView] = useState<View>("response");
  const [baseId, setBaseId] = useState<number | null>(null);
  const { exchange } = api;
  const { entries } = api.session;

  return (
    <div className="min-w-0 space-y-3">
      <div
        role="status"
        className="min-h-32 space-y-1 rounded-xl border border-border bg-card p-3"
      >
        {exchange ? (
          <Headline exchange={exchange} hideNote={lab.hideNote} />
        ) : (
          <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
            <Inbox size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            「送信」を押すと、サーバーの返事がここに出ます。
          </p>
        )}
      </div>
      <Tabs
        label="やり取りの中身"
        items={VIEWS}
        value={view}
        onChange={setView}
        heightClass="h-72"
      >
        {!exchange && (
          <p className="text-sm text-muted-foreground">
            まだ何も送っていません。
          </p>
        )}
        {exchange &&
          view === "response" &&
          (exchange.lost ? (
            <p className="text-sm leading-relaxed text-foreground">
              返事は、届く前に失われました。画面に出せるものはありません。サーバーのデータがどうなったかは、下の表で確かめられます。
            </p>
          ) : (
            <MessageView
              firstLine="状態行"
              parts={responseParts(exchange.response)}
            />
          ))}
        {exchange && view === "request" && (
          <div className="space-y-3">
            <MessageView
              firstLine="要求行"
              parts={requestParts(exchange.request)}
            />
            <div>
              <h5 className="text-xs text-muted-foreground">
                同じものをターミナルから送るとき（User-Agentなどはcurlが足します）
              </h5>
              <pre className="mt-1 rounded-lg bg-muted p-2 font-mono text-xs leading-relaxed whitespace-pre-wrap text-foreground [overflow-wrap:anywhere]">
                {toCurl(exchange.request)}
              </pre>
            </div>
          </div>
        )}
        {exchange && view === "diff" && (
          <DiffView
            lab={lab}
            entries={entries}
            exchange={exchange}
            others={exchangesOf(entries).filter((e) => e.id < exchange.id)}
            baseId={baseId}
            onPickBase={setBaseId}
          />
        )}
      </Tabs>
    </div>
  );
}

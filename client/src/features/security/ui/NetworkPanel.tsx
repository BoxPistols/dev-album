import { Cookie as CookieIcon, Inbox, Server } from "lucide-react";
import type { Actor, LabState, NetworkEntry } from "../engine/types";
import { ACTOR_LABEL, ActorIcon } from "./LabBrowser";

function who(entry: NetworkEntry): React.ReactNode {
  if (entry.actor === "attacker" || entry.actor === "victim") {
    return (
      <span className="inline-flex items-center gap-1">
        <ActorIcon actor={entry.actor} size={12} />
        {entry.actor === "attacker" ? "攻撃者" : "被害者"}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1">
      <Server size={12} aria-hidden="true" />
      {entry.actor === "server" ? "サーバー" : "端末から直接"}
    </span>
  );
}

const KIND_LABEL: Record<NetworkEntry["kind"], string> = {
  navigate: "画面遷移",
  frame: "フレーム",
  subresource: "画像など",
  fetch: "fetch",
  script: "直接",
  server: "サーバー",
};

/** 発生した通信の一覧。選ぶと「サーバーの中」にその通信の中身が出る */
export function NetworkList({
  entries,
  selected,
  onSelect,
}: {
  entries: NetworkEntry[];
  selected: number | null;
  onSelect: (id: number) => void;
}) {
  if (entries.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">まだ通信はありません。</p>
    );
  }
  return (
    <ol className="space-y-2">
      {[...entries].reverse().map((entry) => {
        const url = new URL(entry.request.url);
        const active = entry.id === selected;
        return (
          <li key={entry.id}>
            <button
              type="button"
              onClick={() => onSelect(entry.id)}
              aria-pressed={active}
              className={`w-full text-left rounded-lg border p-2.5 space-y-1 transition-colors duration-150 ${
                active
                  ? "border-primary bg-card"
                  : "border-border bg-card hover:border-primary"
              }`}
            >
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {who(entry)}
                <span>{KIND_LABEL[entry.kind]}</span>
                {entry.initiator && (
                  <span className="break-all">
                    起点: {new URL(entry.initiator).host}
                  </span>
                )}
              </div>
              <p className="text-xs font-mono text-foreground break-all">
                <strong>{entry.request.method}</strong> {url.host}
                {url.pathname}
                {url.search.length > 60
                  ? `${url.search.slice(0, 60)}…`
                  : url.search}{" "}
                →{" "}
                {entry.response.status === 0
                  ? "接続できず"
                  : entry.response.status}
              </p>
              {entry.cookies.length > 0 && (
                <ul className="space-y-0.5">
                  {entry.cookies.map((c, i) => (
                    <li key={i} className="text-xs text-muted-foreground">
                      <CookieIcon
                        size={11}
                        className="inline mr-1"
                        aria-hidden="true"
                      />
                      <span className="font-mono text-foreground">
                        {c.name}
                      </span>
                      {c.sent ? " を送った" : ` を送らなかった: ${c.reason}`}
                    </li>
                  ))}
                </ul>
              )}
              {entry.cookieWarnings.map((w, i) => (
                <p key={i} className="text-xs text-muted-foreground">
                  {w}
                </p>
              ))}
              {entry.note && (
                <p className="text-xs text-muted-foreground">{entry.note}</p>
              )}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** 攻撃者のサイトに届いたリクエスト */
export function AttackerInbox({ state }: { state: LabState }) {
  if (state.attackerLog.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        <Inbox size={14} className="inline mr-1" aria-hidden="true" />
        攻撃者のサイトには、まだ何も届いていません。
      </p>
    );
  }
  return (
    <ol className="space-y-2">
      {[...state.attackerLog].reverse().map((entry, i) => (
        <li
          key={i}
          className="rounded-lg border border-border bg-card p-2.5 space-y-1"
        >
          <p className="text-xs text-muted-foreground">
            送り元:{" "}
            {entry.from === "victim"
              ? "被害者のブラウザ"
              : entry.from === "attacker"
                ? "攻撃者のブラウザ"
                : entry.from === "server"
                  ? "標的のサーバー"
                  : "端末"}
            {entry.headers.referer && ` ／ Referer: ${entry.headers.referer}`}
          </p>
          <p className="text-xs font-mono text-foreground break-all">
            {entry.method} {entry.url}
          </p>
          {Object.keys(entry.query).length > 0 && (
            <ul className="text-xs font-mono text-foreground">
              {Object.entries(entry.query).map(([k, v]) => (
                <li key={k} className="break-all">
                  {k} = {v}
                </li>
              ))}
            </ul>
          )}
          {entry.body && (
            <p className="text-xs font-mono text-foreground break-all">
              本文: {entry.body}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}

/** 役ごとのブラウザが持つCookie */
export function CookieJar({
  state,
  actors,
}: {
  state: LabState;
  actors: Actor[];
}) {
  return (
    <div className="space-y-4">
      {actors.map((actor) => {
        const cookies = state.actors[actor].cookies;
        return (
          <div key={actor} className="space-y-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
              <ActorIcon actor={actor} size={12} />
              {ACTOR_LABEL[actor]}
            </p>
            {cookies.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Cookieはありません。
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="text-xs border-collapse">
                  <thead>
                    <tr>
                      {[
                        "名前",
                        "値",
                        "ドメイン",
                        "HttpOnly",
                        "Secure",
                        "SameSite",
                      ].map((h) => (
                        <th
                          key={h}
                          className="border border-border bg-muted px-2 py-1 text-left font-medium text-foreground"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {cookies.map((c) => (
                      <tr key={`${c.domain}-${c.name}`}>
                        <td className="border border-border px-2 py-1 font-mono text-foreground">
                          {c.name}
                        </td>
                        <td className="border border-border px-2 py-1 font-mono text-foreground break-all">
                          {c.value.slice(0, 16)}
                          {c.value.length > 16 ? "…" : ""}
                        </td>
                        <td className="border border-border px-2 py-1 font-mono text-foreground">
                          {c.domain}
                        </td>
                        <td className="border border-border px-2 py-1 text-foreground">
                          {c.httpOnly ? "あり" : "なし"}
                        </td>
                        <td className="border border-border px-2 py-1 text-foreground">
                          {c.secure ? "あり" : "なし"}
                        </td>
                        <td className="border border-border px-2 py-1 text-foreground">
                          {c.sameSite ?? "指定なし"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

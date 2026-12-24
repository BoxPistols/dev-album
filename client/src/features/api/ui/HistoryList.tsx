import { statusText } from "../engine/http";
import type { BaseState, Lab } from "../engine/types";
import { changeOf } from "./DiffView";
import type { ApiConsoleApi } from "./useApiConsole";

/** これまでのやり取り。新しい順に並べ、選ぶとその時点の返事とデータを見られる */
export default function HistoryList<S extends BaseState>({
  lab,
  api,
}: {
  lab: Lab<S>;
  api: ApiConsoleApi<S>;
}) {
  const { entries } = api.session;
  return (
    <div className="min-w-0">
      <h4 className="mb-1 flex items-center justify-between gap-2 text-sm font-bold text-foreground">
        履歴
        {!api.isLatest && (
          <button
            type="button"
            onClick={() => api.select(null)}
            className="text-xs font-normal text-primary underline underline-offset-2"
          >
            最新に戻る
          </button>
        )}
      </h4>
      <div className="h-56 overflow-auto rounded-xl border border-border bg-card p-1">
        {entries.length === 0 && (
          <p className="px-2 py-1 text-xs text-muted-foreground">
            送ったものが、新しい順に並びます。選ぶと、そのときの返事とデータを見られます。
          </p>
        )}
        <ol reversed>
          {entries.toReversed().map((entry) => {
            const current = entry === api.viewed;
            return (
              <li key={entry.id}>
                <button
                  type="button"
                  aria-current={current ? "true" : undefined}
                  onClick={() => api.select(entry.id)}
                  className={`w-full rounded-lg px-2 py-1.5 text-left text-xs text-foreground transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${
                    current ? "bg-muted font-bold" : "hover:bg-muted"
                  }`}
                >
                  {entry.kind === "exchange" ? (
                    <span className="grid gap-x-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                      <span className="font-mono [overflow-wrap:anywhere]">
                        #{entry.id} {entry.request.method}{" "}
                        {entry.request.target}
                      </span>
                      <span className="text-muted-foreground">
                        {entry.lost
                          ? "返事なし"
                          : statusText(entry.response.status)}
                        、{changeOf(lab, entries, entry)}
                      </span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">
                      #{entry.id} {entry.note}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

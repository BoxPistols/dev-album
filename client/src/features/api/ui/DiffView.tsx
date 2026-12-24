import { useId } from "react";
import { renderMessage, requestParts, responseParts } from "../engine/http";
import { diffLines, summarizeChange } from "../engine/diff";
import type { BaseState, Entry, Exchange, Lab } from "../engine/types";

const MARKS = {
  same: { sign: " ", name: "", style: "text-muted-foreground" },
  added: {
    sign: "+",
    name: "増えた行",
    style: "font-bold text-emerald-700 dark:text-emerald-300",
  },
  removed: {
    sign: "-",
    name: "消えた行",
    style: "text-red-700 line-through dark:text-red-300",
  },
} as const;

function Lines({
  title,
  before,
  after,
}: {
  title: string;
  before: string;
  after: string;
}) {
  const same = before === after;
  return (
    <div>
      <h5 className="text-xs font-bold text-foreground">
        {title}: {same ? "同じ" : "違う所がある"}
      </h5>
      {!same && (
        <ul className="mt-1 font-mono text-xs leading-relaxed">
          {diffLines(before, after).map((line, i) => (
            <li
              key={i}
              className={`grid grid-cols-[1rem_minmax(0,1fr)] ${MARKS[line.mark].style}`}
            >
              <span aria-hidden="true">{MARKS[line.mark].sign}</span>
              <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                {line.mark !== "same" && (
                  <span className="sr-only">{MARKS[line.mark].name}: </span>
                )}
                {line.text}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** 送った側が受け取ったもの。届かなかった返事の中身は、ここでも見せない */
const received = <S extends BaseState>({ lost, response }: Exchange<S>) =>
  lost ? "（返事が届かなかった）" : renderMessage(responseParts(response));

/** データの変化。表の作り方がやり取りの履歴に寄る演習もあるので、その時点までの履歴を渡す */
export function changeOf<S extends BaseState>(
  lab: Lab<S>,
  entries: Entry<S>[],
  entry: Entry<S>,
): string {
  const index = entries.indexOf(entry);
  return summarizeChange(
    lab.tables(entry.before, entries.slice(0, index)),
    lab.tables(entry.after, entries.slice(0, index + 1)),
  );
}

/** 2つの送信を並べて、リクエスト・レスポンス・データの変化の違いを見せる */
export default function DiffView<S extends BaseState>({
  lab,
  entries,
  exchange,
  others,
  baseId,
  onPickBase,
}: {
  lab: Lab<S>;
  entries: Entry<S>[];
  exchange: Exchange<S>;
  /** 比べる相手に選べる、これより前の送信（古い順） */
  others: Exchange<S>[];
  baseId: number | null;
  onPickBase: (id: number) => void;
}) {
  const id = useId();
  const base = others.find((e) => e.id === baseId) ?? others.at(-1);
  if (!base) {
    return (
      <p className="text-sm text-muted-foreground">
        もう1回送ると、前の送信との違いがここに出ます。
      </p>
    );
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-foreground">
        <label htmlFor={id}>比べる相手</label>
        <select
          id={id}
          value={base.id}
          onChange={(event) => onPickBase(Number(event.target.value))}
          className="min-h-9 min-w-0 max-w-full rounded-lg border border-border bg-background px-2 font-mono text-xs text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {others.toReversed().map((e) => (
            <option key={e.id} value={e.id}>
              #{e.id} {e.request.method} {e.request.path}
            </option>
          ))}
        </select>
      </div>
      <div>
        <h5 className="text-xs font-bold text-foreground">サーバーのデータ</h5>
        <ul className="mt-1 text-xs text-foreground">
          <li>
            #{base.id}: {changeOf(lab, entries, base)}
          </li>
          <li>
            #{exchange.id}: {changeOf(lab, entries, exchange)}
          </li>
        </ul>
      </div>
      <Lines
        title="リクエスト"
        before={renderMessage(requestParts(base.request))}
        after={renderMessage(requestParts(exchange.request))}
      />
      <Lines
        title="レスポンス"
        before={received(base)}
        after={received(exchange)}
      />
    </div>
  );
}

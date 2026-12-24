import {
  Archive,
  CircleAlert,
  Dot,
  Globe,
  Monitor,
  Server,
  type LucideIcon,
} from "lucide-react";
import { useMemo } from "react";
import { formatMs, groupLog, headingOf, rowOf, type LogGroup, type LogRow } from "../core/log-text";
import type { BuildRow, LabState, LogEntry } from "../core/types";

const ICONS: Record<LogRow["tone"], LucideIcon> = {
  server: Server,
  browser: Monitor,
  network: Globe,
  cache: Archive,
  error: CircleAlert,
  plain: Dot,
};

function Row({ entry, longest }: { entry: LogEntry; longest: number }) {
  const { title, code, tone } = rowOf(entry);
  const Icon = ICONS[tone];
  const { ms } = entry;
  return (
    <li className="grid grid-cols-[1rem_1fr_auto] items-start gap-x-2 py-1 text-xs leading-relaxed">
      <Icon size={14} aria-hidden="true" className="mt-0.5 text-muted-foreground" />
      <span className={`min-w-0 ${tone === "error" ? "font-bold text-red-700 dark:text-red-300" : "text-foreground"}`}>
        {title}
        <span className="block break-all font-mono text-muted-foreground">{code}</span>
      </span>
      <span className="w-16 text-right font-mono tabular-nums text-foreground">
        {ms === undefined ? (entry.text === "paused" || entry.text === "aborted" ? "" : "…") : ms > 0 ? formatMs(ms) : ""}
        {/* 待った長さを、いちばん長い行に対する割合で見せる */}
        {ms !== undefined && ms > 0 && (
          <span aria-hidden="true" className="mt-0.5 block h-1 rounded-full bg-muted">
            <span className="ml-auto block h-1 rounded-full bg-primary" style={{ width: `${Math.max(4, (ms / longest) * 100)}%` }} />
          </span>
        )}
      </span>
    </li>
  );
}

function Group({ group: { head, rows } }: { group: LogGroup }) {
  const heading = headingOf(head);
  const longest = Math.max(1, head.ms ?? 0, ...rows.map(({ ms = 0 }) => ms));
  return (
    <li className="px-3 py-2">
      <p className="flex flex-wrap items-baseline gap-x-2 text-xs text-foreground">
        <strong className="min-w-0 break-all font-mono">{heading.code || "サーバー"}</strong>
        <span>{heading.title}</span>
        <span className="ml-auto font-mono tabular-nums">
          {heading.result}
          {head.ms !== undefined && head.ms > 0 && ` ${formatMs(head.ms)}`}
        </span>
      </p>
      {rows.length > 0 ? (
        <ul className="mt-1">
          {rows.map((entry) => (
            <Row key={entry.id} entry={entry} longest={longest} />
          ))}
        </ul>
      ) : (
        // 先読みとビルドの見出しは、1行だけで足りる
        head.via !== "prefetch" &&
        head.via !== "build" && (
          <p className="mt-1 text-xs text-muted-foreground">
            {head.ms === undefined ? "動いています" : "サーバーの部品は動いていません"}
          </p>
        )
      )}
    </li>
  );
}

const BUILD_MARK: Record<BuildRow["kind"], { mark: string; label: string }> = {
  static: { mark: "○", label: "前もって作った画面" },
  partial: { mark: "◐", label: "枠だけ前もって作り、残りは開かれたときに作る" },
  dynamic: { mark: "ƒ", label: "開かれるたびに作る" },
  proxy: { mark: "ƒ", label: "proxy" },
};

export function BuildTable({ rows }: { rows: readonly BuildRow[] }) {
  return (
    <div className="overflow-x-auto border-b border-border px-3 py-2">
      <table className="w-full text-left text-xs text-foreground">
        <caption className="pb-1 text-left font-bold">next buildの結果</caption>
        <thead className="text-muted-foreground">
          <tr>
            <th scope="col" className="pr-3 font-medium">URL</th>
            <th scope="col" className="pr-3 font-medium">作り方</th>
            <th scope="col" className="font-medium">作り直すまで</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ path, kind, revalidate }) => (
            <tr key={path + kind} className="align-top">
              <td className="whitespace-nowrap pr-3 font-mono">
                {BUILD_MARK[kind].mark} {path}
              </td>
              <td className="pr-3">{BUILD_MARK[kind].label}</td>
              <td className="whitespace-nowrap font-mono">{revalidate ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** サーバーで何が、どの順に、どれだけの時間で動いたか */
export default function ServerLog({ log, build }: Pick<LabState, "log" | "build">) {
  const groups = useMemo(() => groupLog(log), [log]);
  return (
    <>
      {build && build.length > 0 && <BuildTable rows={build} />}
      {groups.length === 0 ? (
        <p className="p-3 text-xs text-muted-foreground">画面を開くと、サーバーで動いたファイルがここに並びます</p>
      ) : (
        <ol className="divide-y divide-border">
          {groups.map((group) => (
            <Group key={group.head.id} group={group} />
          ))}
        </ol>
      )}
    </>
  );
}

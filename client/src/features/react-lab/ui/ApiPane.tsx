import { ArrowUpDown } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import { PANE } from "@/features/nextjs/ui/styles";
import { statusText } from "../core/describe";
import type { LabApi, ReactLabState } from "../types";
import type { Lab } from "./useReactLab";

/** 記録に出す、いちばん新しい通信の数 */
const SHOWN = 3;

function RequestLog({ requests }: Pick<ReactLabState, "requests">) {
  if (requests.length === 0)
    return <p className="text-xs leading-relaxed text-muted-foreground">この画面を開いてからの通信は、まだありません</p>;
  return (
    <ol className="space-y-1">
      {requests.slice(-SHOWN).map((request) => (
        <li key={request.id} className="flex flex-wrap items-baseline gap-x-2 text-xs text-foreground">
          <code className="min-w-0 break-all font-mono">
            {request.method} {request.url}
          </code>
          <span className="text-muted-foreground">{statusText(request)}</span>
          {request.body !== undefined && (
            <span className="w-full break-all font-mono text-muted-foreground">送った内容 {JSON.stringify(request.body)}</span>
          )}
        </li>
      ))}
    </ol>
  );
}

/** APIの返事を選ぶ。選ぶと画面を開き直し、はじめから通信する */
export default function ApiPane({ apis, lab: { state, act } }: { apis: readonly LabApi[]; lab: Lab }) {
  return (
    <section aria-label="APIの返事" className={`${PANE} space-y-3 p-3`}>
      {apis.map(({ url, label, modes }) => (
        <Choices
          key={url}
          label={`${label}の返事（選ぶと、画面を開き直します）`}
          showLabel
          items={modes.map((mode) => ({ label: mode.label, value: mode.id }))}
          value={state.modes[url]}
          onPick={(mode) => act((session) => session.setMode(url, mode))}
        />
      ))}
      <div className="min-h-24 space-y-1.5 border-t border-border pt-3">
        <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
          <ArrowUpDown size={14} aria-hidden="true" />
          通信の記録（{state.requests.length}回）
        </p>
        <RequestLog requests={state.requests} />
      </div>
    </section>
  );
}

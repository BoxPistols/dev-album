import { CheckCircle2, Circle, RotateCcw, Trash2, Zap } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import Verdict from "@/features/course/ui/Verdict";
import { SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import { toIso } from "../engine/http";
import { exchangesOf } from "../engine/session";
import { COMMON_OMITS, type BaseState, type Lab } from "../engine/types";
import Diagnosis from "./Diagnosis";
import ExchangePanel from "./ExchangePanel";
import HistoryList from "./HistoryList";
import Missions from "./Missions";
import RequestEditor from "./RequestEditor";
import ServerData from "./ServerData";
import { useApiConsole } from "./useApiConsole";

const clockText = (now: number) =>
  toIso(now).replace("T", " ").replace("Z", "（UTC）");

/** リクエストを書いて送り、返事とサーバーのデータの変化を見る画面。中身はlabの設定で決まる */
export default function ApiConsole<S extends BaseState>({
  lab,
}: {
  lab: Lab<S>;
}) {
  const api = useApiConsole(lab);
  const { exchange, tables, session } = api;
  const example = lab.examples.find((e) => e.id === api.exampleId);
  const collected = new Set(
    exchangesOf(session.entries).map((e) => e.response.status),
  );
  const reading =
    lab.reader && exchange && !exchange.lost
      ? lab.reader.read(exchange.response)
      : null;

  return (
    <LabFrame title={lab.title} hint={lab.hint}>
      <Missions missions={lab.missions} achieved={api.achieved} />

      <Choices
        label="例を読み込む（欄に入るだけで、まだ送りません）"
        showLabel
        items={lab.examples.map(({ id, label }) => ({ label, value: id }))}
        value={api.exampleId}
        onPick={api.pickExample}
      />

      <div className="grid items-start gap-3 lg:grid-cols-2">
        <RequestEditor lab={lab} api={api} />
        <ExchangePanel lab={lab} api={api} />
      </div>
      <p
        role="status"
        className="min-h-10 text-sm font-medium text-foreground sm:min-h-5"
      >
        {api.message}
      </p>

      {example?.diagnosis && lab.causes && (
        <Diagnosis
          key={example.id}
          diagnosis={example.diagnosis}
          causes={lab.causes}
        />
      )}

      {lab.reader && (
        <div className="space-y-2 rounded-xl border border-border bg-card p-3">
          <h4 className="text-sm font-bold text-foreground">
            {lab.reader.title}
          </h4>
          <pre className="rounded-lg bg-muted p-2 font-mono text-xs leading-relaxed whitespace-pre-wrap text-foreground [overflow-wrap:anywhere]">
            {lab.reader.code}
          </pre>
          <div role="status" className="min-h-10">
            {reading ? (
              <Verdict ok={reading.ok}>
                <span className="text-xs font-normal">結果: </span>
                {reading.text}
              </Verdict>
            ) : (
              <p className="text-sm text-muted-foreground">
                返事が届くと、このコードで読んだ結果が出ます。
              </p>
            )}
          </div>
        </div>
      )}

      {lab.collection && (
        <div>
          <h4 className="mb-1 text-sm font-bold text-foreground">
            {lab.collection.label}
          </h4>
          <ul className="flex flex-wrap gap-2">
            {lab.collection.items.map(({ status, label }) => {
              const done = collected.has(status);
              const Icon = done ? CheckCircle2 : Circle;
              return (
                <li
                  key={status}
                  className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs ${
                    done
                      ? "border-primary bg-card text-foreground"
                      : "border-border bg-card text-muted-foreground"
                  }`}
                >
                  <Icon
                    size={13}
                    role="img"
                    aria-label={done ? "出した" : "まだ"}
                  />
                  <span className="font-mono font-bold">{status}</span>
                  {label}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {(lab.events || lab.showClock) && (
        <div className="space-y-2 rounded-xl border border-border bg-card p-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h4 className="text-sm font-bold text-foreground">
              サーバーの側で起きること
            </h4>
            {lab.showClock && (
              <p className="font-mono text-xs text-foreground">
                <span className="font-sans text-muted-foreground">
                  サーバーの時計{" "}
                </span>
                {clockText(session.state.now)}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {lab.events?.map((event) => (
              <button
                key={event.id}
                type="button"
                onClick={() => api.runEvent(event)}
                className={SECONDARY_BUTTON}
              >
                <Zap size={14} aria-hidden="true" />
                {event.label}
              </button>
            ))}
          </div>
          <p role="status" className="min-h-4 text-xs text-foreground">
            {api.viewed?.kind === "event" ? api.viewed.note : ""}
          </p>
        </div>
      )}

      {!api.isLatest && (
        <p className="text-xs text-foreground">
          履歴の#{api.viewed?.id}の直後のデータを見ています。
        </p>
      )}
      <div
        className={`grid items-start gap-3 ${tables.after.length > 1 ? "lg:grid-cols-2" : ""}`}
      >
        {tables.after.map((table, i) => (
          <ServerData
            key={table.title}
            before={tables.before[i]}
            after={table}
          />
        ))}
      </div>
      <HistoryList lab={lab} api={api} />

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={api.reset} className={SECONDARY_BUTTON}>
          <RotateCcw size={14} aria-hidden="true" />
          はじめの状態に戻す
        </button>
        <button
          type="button"
          onClick={api.clearAll}
          className={SECONDARY_BUTTON}
        >
          <Trash2 size={14} aria-hidden="true" />
          履歴と達成の印を消す
        </button>
      </div>
      <ul className="space-y-1 text-xs leading-relaxed text-muted-foreground">
        {[COMMON_OMITS, ...lab.omits].map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
    </LabFrame>
  );
}

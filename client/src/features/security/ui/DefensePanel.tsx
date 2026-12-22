import { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Eye,
  FlaskConical,
  Lightbulb,
  Play,
  RotateCcw,
  ShieldCheck,
  Target,
  XCircle,
} from "lucide-react";
import { HighlightedEditor } from "@/components/CodingChallenge";
import CodeBlock from "@/components/CodeBlock";
import type { Mission, Scenario } from "../engine/types";
import type { SecurityLabApi } from "@/hooks/useSecurityLab";

function MissionItem({ mission, done }: { mission: Mission; done: boolean }) {
  const [opened, setOpened] = useState(0);
  const hints = mission.hints ?? [];
  return (
    <li className="rounded-lg border border-border bg-card p-3 space-y-2">
      <div className="flex items-start gap-2">
        {done ? (
          <CheckCircle2
            size={18}
            className="mt-0.5 shrink-0 text-emerald-700 dark:text-emerald-300"
            aria-label="達成"
          />
        ) : (
          <Circle
            size={18}
            className="mt-0.5 shrink-0 text-muted-foreground"
            aria-label="未達成"
          />
        )}
        <div className="space-y-0.5">
          <p className="text-sm font-medium text-foreground">
            {mission.phase === "attack" ? (
              <Target
                size={13}
                className="inline mr-1 -mt-0.5"
                aria-hidden="true"
              />
            ) : (
              <ShieldCheck
                size={13}
                className="inline mr-1 -mt-0.5"
                aria-hidden="true"
              />
            )}
            {mission.title}
          </p>
          {mission.detail && (
            <p className="text-xs text-muted-foreground">{mission.detail}</p>
          )}
        </div>
      </div>
      {hints.length > 0 && (
        <div className="pl-7 space-y-1">
          {hints.slice(0, opened).map((hint, i) => (
            <p key={i} className="text-xs text-foreground">
              <Lightbulb
                size={12}
                className="inline mr-1 -mt-0.5 text-amber-700 dark:text-amber-300"
                aria-hidden="true"
              />
              {hint}
            </p>
          ))}
          {opened < hints.length && (
            <button
              type="button"
              onClick={() => setOpened((n) => n + 1)}
              className="text-xs text-primary underline underline-offset-2"
            >
              手がかりを1つ開く（{opened}/{hints.length}）
            </button>
          )}
        </div>
      )}
    </li>
  );
}

export function MissionList({
  scenario,
  lab,
}: {
  scenario: Scenario;
  lab: SecurityLabApi;
}) {
  return (
    <ol className="space-y-2">
      {scenario.missions.map((mission) => (
        <MissionItem
          key={mission.id}
          mission={mission}
          done={
            mission.phase === "attack"
              ? lab.achieved.includes(mission.id)
              : lab.defended
          }
        />
      ))}
    </ol>
  );
}

export function DefensePanel({
  scenario,
  lab,
}: {
  scenario: Scenario;
  lab: SecurityLabApi;
}) {
  const [showSolution, setShowSolution] = useState(false);
  const [showBase, setShowBase] = useState(false);
  const changed = lab.draft !== lab.running;
  const target = scenario.sites.find((s) => s.origin === scenario.target);

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-border overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-border bg-muted px-3 py-2">
          <span className="text-xs font-medium text-foreground">
            {target?.label}
            のサーバーのコード（このページの中で直す。保存できるブラウザでは自動で保存）
          </span>
          {changed && (
            <span className="text-xs text-muted-foreground">
              未反映の変更あり
            </span>
          )}
        </div>
        <HighlightedEditor
          code={lab.draft}
          onChange={lab.setDraft}
          minHeight={220}
          ariaLabel="サーバーのコードのエディタ"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void lab.runTests()}
          disabled={lab.busy}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60"
        >
          <FlaskConical size={14} aria-hidden="true" />
          テストを実行
        </button>
        <button
          type="button"
          onClick={() => void lab.restart(lab.draft)}
          disabled={lab.busy}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-sm text-foreground hover:border-primary disabled:opacity-60"
        >
          <Play size={14} aria-hidden="true" />
          このコードでサーバーを動かして試す
        </button>
        <button
          type="button"
          onClick={() => setShowSolution((v) => !v)}
          aria-expanded={showSolution}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-sm text-foreground hover:border-primary"
        >
          <Eye size={14} aria-hidden="true" />
          模範解答と要点
        </button>
        <button
          type="button"
          disabled={lab.busy}
          onClick={() => {
            if (
              window.confirm(
                "コードと達成状況を最初に戻します。よろしいですか？",
              )
            )
              lab.resetAll();
          }}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-sm text-foreground hover:border-primary"
        >
          <RotateCcw size={14} aria-hidden="true" />
          最初に戻す
        </button>
      </div>

      {lab.tests && (
        <ul className="space-y-1.5" aria-label="テストの結果">
          {lab.tests.map((test) => (
            <li
              key={test.id}
              className="flex items-start gap-2 rounded-lg border border-border bg-card p-2.5"
            >
              {test.pass ? (
                <CheckCircle2
                  size={16}
                  className="mt-0.5 shrink-0 text-emerald-700 dark:text-emerald-300"
                  aria-label="通過"
                />
              ) : (
                <XCircle
                  size={16}
                  className="mt-0.5 shrink-0 text-red-700 dark:text-red-300"
                  aria-label="失敗"
                />
              )}
              <div className="space-y-0.5">
                <p className="text-sm text-foreground">
                  <span className="mr-1.5 rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
                    {test.kind === "attack" ? "攻撃が止まるか" : "正規の利用"}
                  </span>
                  {test.label}
                </p>
                <p className="text-xs text-muted-foreground">{test.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {showSolution && (
        <div className="space-y-2 rounded-xl border border-border bg-card p-3">
          <ul className="space-y-1 text-sm text-foreground list-disc pl-5">
            {scenario.solutionNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
          <CodeBlock
            code={scenario.solutionCode}
            language="js"
            title="模範解答"
          />
          <button
            type="button"
            onClick={() => lab.setDraft(scenario.solutionCode)}
            className="text-xs text-primary underline underline-offset-2"
          >
            模範解答をエディタに入れる
          </button>
        </div>
      )}

      {target && (
        <div>
          <button
            type="button"
            onClick={() => setShowBase((v) => !v)}
            aria-expanded={showBase}
            className="text-xs text-primary underline underline-offset-2"
          >
            {showBase
              ? "サーバーの残りのコードを閉じる"
              : "サーバーの残りのコード（直す対象の外。参考）を見る"}
          </button>
          {showBase && (
            <CodeBlock
              code={target.code.trim()}
              language="js"
              title="共通の部分"
            />
          )}
        </div>
      )}
    </div>
  );
}

import { useState } from "react";
import { ArrowDown, Check, Copy, FileText, User, Bot } from "lucide-react";
import LabFrame from "@/features/course/ui/LabFrame";
import Choices from "@/features/course/ui/Choices";
import { COPY_FAILED, useCopy } from "@/hooks/useCopy";
import {
  canHappen,
  SCENES,
  stepsFor,
  TROUBLES,
  TROUBLE_NOTE,
  WHO_LABEL,
  type SceneId,
  type TroubleId,
} from "./handoff";

function Command({ text }: { text: string }) {
  const { status, copy } = useCopy();
  const isPrompt = text.startsWith("> ");
  const body = isPrompt ? text.slice(2) : text;
  return (
    <div className="mt-2 rounded-lg border border-border bg-background">
      <div className="flex items-center justify-between gap-2 pl-3 text-xs text-muted-foreground">
        {isPrompt ? "Claude Codeに頼む文" : "ターミナルで打つコマンド"}
        <button
          type="button"
          onClick={() => copy(body)}
          className="inline-flex min-h-11 items-center gap-1 rounded-lg px-3 text-foreground hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {status === "copied" ? (
            <Check size={14} aria-hidden="true" />
          ) : (
            <Copy size={14} aria-hidden="true" />
          )}
          {status === "copied" ? "コピーした" : "コピー"}
        </button>
      </div>
      <pre className="whitespace-pre-wrap break-words px-3 pb-3 font-mono text-xs leading-relaxed text-foreground">
        {body}
      </pre>
      <p
        role="status"
        className="px-3 pb-3 text-xs text-foreground empty:hidden"
      >
        {status === "failed" && COPY_FAILED}
      </p>
    </div>
  );
}

/** 場面と困りごとを選ぶと、3つのCLIと人の受け渡しが順に並ぶ */
export default function HandoffBoard() {
  const [scene, setScene] = useState<SceneId>("plan");
  const [trouble, setTrouble] = useState<TroubleId>("none");
  const steps = stepsFor(scene, trouble);
  const troubles = TROUBLES.filter(({ value }) => canHappen(scene, value));

  const pickScene = (next: SceneId) => {
    setScene(next);
    if (!canHappen(next, trouble)) setTrouble("none");
  };

  return (
    <LabFrame
      title="誰が何をして、何を渡すか"
      hint="場面を選ぶと、順番とコマンドが並びます。困りごとも選んで、どの手順が変わるかを見比べてください。"
    >
      <Choices
        label="場面"
        showLabel
        items={SCENES}
        value={scene}
        onPick={pickScene}
      />
      <Choices
        label="起きたこと"
        showLabel
        items={troubles}
        value={trouble}
        onPick={setTrouble}
      />
      <p role="status" className="text-sm leading-relaxed text-foreground">
        {TROUBLE_NOTE[trouble]}
      </p>
      <ol className="space-y-1">
        {steps.map((step, index) => {
          const Icon = step.by === "human" ? User : Bot;
          return (
            <li key={`${scene}-${index}`}>
              <div
                className={`rounded-lg border bg-card p-3 ${
                  step.state === "same"
                    ? "border-border"
                    : step.state === "skip"
                      ? "border-dashed border-muted-foreground"
                      : "border-primary"
                }`}
              >
                <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-foreground">
                  <span className="tabular-nums">{index + 1}</span>
                  <Icon size={16} aria-hidden="true" />
                  {WHO_LABEL[step.by]}
                  {step.state !== "same" && (
                    <span className="rounded border border-current px-1.5 text-xs font-medium">
                      {step.state === "skip" ? "休む" : "やり方を変える"}
                    </span>
                  )}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-foreground">
                  {step.does}
                </p>
                {step.run && <Command key={step.run} text={step.run} />}
              </div>
              {index < steps.length - 1 && (
                <p className="flex min-h-7 items-center gap-1.5 pl-3 text-xs text-muted-foreground">
                  <ArrowDown size={14} aria-hidden="true" />
                  {step.gives && (
                    <>
                      <FileText size={14} aria-hidden="true" />
                      <span className="min-w-0 break-words">
                        渡す物: {step.gives}
                      </span>
                    </>
                  )}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <p className="text-xs leading-relaxed text-muted-foreground">
        役割の分け方は、このページで勧める一例です。app・app-codex・app-agyは、並べて置いた作業フォルダの名前です。
      </p>
    </LabFrame>
  );
}

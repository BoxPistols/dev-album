import { useState } from "react";
import { RotateCcw } from "lucide-react";
import LabFrame from "@/features/course/ui/LabFrame";
import Verdict from "@/features/course/ui/Verdict";
import { SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import { CALL_LABEL, FINDINGS, type Call } from "./triage";

const CALLS = Object.keys(CALL_LABEL) as Call[];

/** 2つのCLIから届いた指摘を、確かめた結果を見て分ける */
export default function TriageLab() {
  const [calls, setCalls] = useState<Record<number, Call>>({});
  const done = Object.keys(calls).length;
  const right = FINDINGS.filter(({ answer }, i) => calls[i] === answer).length;

  return (
    <LabFrame
      title="届いた指摘を分ける"
      hint="2つのCLIから5件の指摘が届き、Claude Codeが確かめたところです。確かめた結果を読んで、扱いを選んでください。"
    >
      <ul className="space-y-3">
        {FINDINGS.map((finding, i) => {
          const call = calls[i];
          return (
            <li
              key={finding.place}
              className="rounded-lg border border-border bg-card p-4"
            >
              <p className="break-words font-mono text-xs text-muted-foreground">
                {finding.place}（{finding.who}）
              </p>
              <p className="mt-1 text-sm font-bold text-foreground">
                {finding.claim}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-foreground">
                確かめた結果: {finding.checked}
              </p>
              <div
                role="group"
                aria-label={`${finding.claim}の扱い`}
                className="mt-3 flex flex-wrap gap-2"
              >
                {CALLS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={call === value}
                    onClick={() => setCalls({ ...calls, [i]: value })}
                    className={`${SECONDARY_BUTTON} aria-pressed:border-primary aria-pressed:font-bold`}
                  >
                    {CALL_LABEL[value]}
                  </button>
                ))}
              </div>
              <div role="status" className="mt-3 empty:hidden">
                {call && (
                  <>
                    <Verdict ok={call === finding.answer}>
                      {call === finding.answer
                        ? `${CALL_LABEL[call]}で合っています`
                        : "確かめた結果を、もう一度読んでみましょう"}
                    </Verdict>
                    {call === finding.answer && (
                      <p className="mt-1 text-sm leading-relaxed text-foreground">
                        {finding.why}
                      </p>
                    )}
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-foreground">
          {right === FINDINGS.length
            ? "5件とも分けられました。直すのは2件です。"
            : `${right} / ${FINDINGS.length}件`}
        </p>
        <button
          type="button"
          disabled={done === 0}
          onClick={() => setCalls({})}
          className={SECONDARY_BUTTON}
        >
          <RotateCcw size={16} aria-hidden="true" />
          はじめから
        </button>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        指摘とファイルは作例です。
      </p>
    </LabFrame>
  );
}

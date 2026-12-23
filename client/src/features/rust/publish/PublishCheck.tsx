import { useState } from "react";
import { ListChecks } from "lucide-react";
import { CHOICE_ROW } from "@/features/course/ui/buttons";
import LabFrame from "@/features/course/ui/LabFrame";
import Terminal from "@/features/course/ui/Terminal";
import Verdict from "@/features/course/ui/Verdict";
import { CHECKS } from "./checks";

/** 公開する前の確認リスト。チェックは、ページを開いているあいだだけ残る */
export default function PublishCheck() {
  const [done, setDone] = useState<ReadonlySet<string>>(new Set());
  const toggle = (title: string) => {
    const next = new Set(done);
    if (!next.delete(title)) next.add(title);
    setDone(next);
  };

  return (
    <LabFrame
      title="公開する前の確認リスト"
      place="terminal"
      hint="自分のPCでコマンドを打ち、書いてあるとおりになったらチェックを付けます。"
    >
      <ol className="space-y-3">
        {CHECKS.map(({ title, what, run, expect, otherwise }) => (
          <li
            key={title}
            className="space-y-3 rounded-xl border border-border bg-card p-4"
          >
            <div className="space-y-1 text-sm leading-relaxed">
              <p className="font-bold text-foreground">{title}</p>
              <p className="text-muted-foreground">{what}</p>
            </div>
            <Terminal run={run} />
            <label className={CHOICE_ROW}>
              <input
                type="checkbox"
                checked={done.has(title)}
                onChange={() => toggle(title)}
                className="size-4 shrink-0 accent-primary"
              />
              <span className="min-w-0 break-words">{expect}</span>
            </label>
            <ul className="space-y-1 text-xs leading-relaxed text-muted-foreground">
              {otherwise.map((text, i) => (
                <li key={i} className="break-words">
                  {text}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <div role="status">
        {done.size === CHECKS.length ? (
          <Verdict ok>3つとも確かめました。公開へ進めます</Verdict>
        ) : (
          <p className="flex items-center gap-1.5 text-sm text-foreground">
            <ListChecks size={16} aria-hidden="true" className="text-primary" />
            残り{CHECKS.length - done.size}つを確かめます
          </p>
        )}
      </div>
    </LabFrame>
  );
}

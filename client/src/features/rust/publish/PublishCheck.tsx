import { useState } from "react";
import { ListChecks } from "lucide-react";
import LabFrame from "../ui/LabFrame";
import Terminal from "../ui/Terminal";
import Verdict from "../ui/Verdict";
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
      hint="自分のPCでコマンドを打ち、書いてあるとおりになったらチェックを付けます。"
    >
      <ol className="space-y-3">
        {CHECKS.map(({ title, cmd, expect, otherwise }) => (
          <li
            key={title}
            className="space-y-3 rounded-xl border border-border bg-card p-4"
          >
            <p className="text-sm font-bold text-foreground">{title}</p>
            <Terminal run={{ cmd }} />
            <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border px-3 py-2 text-sm text-foreground has-[:checked]:border-primary has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary">
              <input
                type="checkbox"
                checked={done.has(title)}
                onChange={() => toggle(title)}
                className="size-4 shrink-0 accent-primary"
              />
              <span className="min-w-0 break-words">{expect}</span>
            </label>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {otherwise}
            </p>
          </li>
        ))}
      </ol>
      <div role="status">
        {done.size === CHECKS.length ? (
          <Verdict ok>3つとも確かめました。公開へ進めます</Verdict>
        ) : (
          <p className="flex items-center gap-1.5 text-sm text-foreground">
            <ListChecks size={16} aria-hidden="true" className="text-primary" />
            {CHECKS.length}つのうち、{done.size}つを確かめました
          </p>
        )}
      </div>
    </LabFrame>
  );
}

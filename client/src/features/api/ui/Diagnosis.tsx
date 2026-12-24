import { useState } from "react";
import Choices from "@/features/course/ui/Choices";
import Verdict from "@/features/course/ui/Verdict";
import type { Example } from "../engine/types";

/** 症状の原因を選ぶ問い。例を読み込み直すと、選んだものも消える（呼ぶ側でkeyを付ける） */
export default function Diagnosis({
  diagnosis: { answer, why },
  causes,
}: {
  diagnosis: NonNullable<Example["diagnosis"]>;
  causes: string[];
}) {
  const [picked, setPicked] = useState("");
  const ok = picked === answer;
  return (
    <div className="space-y-2 rounded-xl border border-border bg-card p-3">
      <Choices
        label="原因はどれか（返事を読んで選ぶ）"
        showLabel
        items={causes.map((cause) => ({ label: cause, value: cause }))}
        value={picked}
        onPick={setPicked}
      />
      <div role="status" className="min-h-16 text-sm text-foreground">
        {picked && (
          <Verdict ok={ok}>
            {ok
              ? `${answer}が原因です`
              : `${picked}ではなさそうです。ステータスコードと本文のdetailを、もう一度読みます`}
          </Verdict>
        )}
        {ok && <p className="mt-1 leading-relaxed">{why}</p>}
      </div>
    </div>
  );
}

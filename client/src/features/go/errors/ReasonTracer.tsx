import { useState } from "react";
import { CircleCheck, CircleMinus, Package, PackageOpen } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import { CHECKS, FAILURES } from "./layers";

const ITEMS = FAILURES.map((value) => ({ label: value.label, value }));

/** エラーの包みと、reasonが理由を決める順番を見る */
export default function ReasonTracer() {
  const [failure, setFailure] = useState(FAILURES[0]);
  const { layers, hit, shown } = failure;
  return (
    <LabFrame
      title="エラーの包みを開いて、理由を決める"
      hint="失敗を選ぶと、エラーが何重に包まれているかと、どの検査で見分けたかが分かります。"
    >
      <Choices label="失敗" items={ITEMS} value={failure} onPick={setFailure} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <p className="mb-1 text-xs text-muted-foreground">
            返ってきたエラー（外側から）
          </p>
          <ol className="space-y-2">
            {layers.map(({ type, text }, i) => {
              const Icon = i < layers.length - 1 ? Package : PackageOpen;
              return (
                <li
                  key={type}
                  style={{ marginLeft: `${i * 1.25}rem` }}
                  className="flex gap-2 rounded-lg border border-border bg-card p-3 text-sm"
                >
                  <Icon
                    size={18}
                    aria-hidden="true"
                    className="shrink-0 text-primary"
                  />
                  <span className="min-w-0 break-words">
                    <code className="text-xs text-muted-foreground">
                      {type}
                    </code>
                    <span className="mt-1 block text-foreground">{text}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="min-w-0">
          <p className="mb-1 text-xs text-muted-foreground">
            reasonが、上から順に調べる
          </p>
          <ol className="space-y-2">
            {CHECKS.map(({ code, text }, i) => {
              const Icon = i === hit ? CircleCheck : CircleMinus;
              return (
                <li
                  key={code}
                  className={`flex gap-2 rounded-lg border bg-card p-3 text-sm ${
                    i === hit
                      ? "border-primary font-bold text-foreground"
                      : "border-border text-muted-foreground"
                  } ${i > hit ? "border-dashed" : ""}`}
                >
                  <Icon
                    size={18}
                    aria-hidden="true"
                    className={`shrink-0 ${i === hit ? "text-primary" : ""}`}
                  />
                  <span className="min-w-0 break-words">
                    <code className="text-xs">{code}</code>
                    <span className="mt-1 block text-xs font-normal">
                      {i < hit
                        ? "当てはまらない"
                        : i === hit
                          ? `当てはまる: ${text}`
                          : "ここまで来ない"}
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <p role="status" className="text-sm text-foreground">
        画面に出る文: <strong>{shown}</strong>
      </p>
    </LabFrame>
  );
}

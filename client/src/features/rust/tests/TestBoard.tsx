import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import Verdict from "@/features/course/ui/Verdict";
import { BOARDS } from "./data";

const ITEMS = BOARDS.map((board) => ({ label: board.label, value: board }));

/** コードの決まりを1つ壊し、どのテストが失敗するかを見る。結果は、実際に動かした記録 */
export default function TestBoard() {
  const [board, setBoard] = useState(BOARDS[0]);
  const { change, note, tests } = board;
  const failed = tests.find((test) => !test.ok);

  return (
    <LabFrame
      title="決まりを1つ壊して、テストを動かす"
      hint="変え方を選ぶと、cargo testの結果が出ます。どのテストが失敗するかを、先に予想してみてください。"
    >
      <Choices items={ITEMS} value={board} onPick={setBoard} />
      <div className="min-h-22 rounded-lg border border-border bg-card p-3 text-sm text-foreground">
        {change ? (
          <>
            <p className="text-xs text-muted-foreground">
              変えたところ（{change.file}）
            </p>
            <dl className="mt-1.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
              <dt className="text-muted-foreground">前</dt>
              <dd className="min-w-0 break-words font-mono">{change.from}</dd>
              <dt className="text-muted-foreground">後</dt>
              <dd className="min-w-0 break-words font-mono font-bold">
                {change.to}
              </dd>
            </dl>
          </>
        ) : (
          <p>コードは、このページで書いたままです。</p>
        )}
      </div>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <ul aria-label="テストの結果" className="space-y-1">
          {tests.map(({ name, ok }) => {
            const Icon = ok ? CheckCircle2 : XCircle;
            return (
              <li
                key={name}
                className={`flex min-h-9 items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-sm text-foreground ${
                  ok ? "border-border" : "border-primary font-bold"
                }`}
              >
                <Icon
                  size={16}
                  aria-hidden="true"
                  className={`shrink-0 ${
                    ok
                      ? "text-emerald-700 dark:text-emerald-300"
                      : "text-red-700 dark:text-red-300"
                  }`}
                />
                <span className="min-w-0 break-words">{name}</span>
                <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                  {ok ? "通った" : "失敗"}
                </span>
              </li>
            );
          })}
        </ul>
        <div className="min-w-0 space-y-2 rounded-lg border border-border bg-card p-3">
          <div role="status" className="space-y-2">
            {failed ? (
              <Verdict ok={false}>失敗: {failed.name}</Verdict>
            ) : (
              <Verdict ok>すべて通った</Verdict>
            )}
            <p className="text-sm leading-relaxed text-foreground">{note}</p>
          </div>
          {failed && (
            <pre className="whitespace-pre-wrap break-words text-xs leading-relaxed text-muted-foreground">
              {failed.reason}
            </pre>
          )}
        </div>
      </div>
    </LabFrame>
  );
}

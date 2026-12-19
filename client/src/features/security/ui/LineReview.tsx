import { useState } from "react";
import { CheckCircle2, CircleDashed, XCircle } from "lucide-react";

export interface ReviewLine {
  text: string;
  /** 問題のある行なら、その理由。問題のない行はundefined */
  risk?: string;
}

/**
 * 設定ファイルやコードを1行ずつ選び、問題のある行を指摘する練習。
 * 選んで「答え合わせ」を押すと、見つけた行・見落とした行・問題のない行を選んだ場合を示す
 */
export default function LineReview({
  title,
  lines,
  intro,
}: {
  title: string;
  lines: ReviewLine[];
  intro: string;
}) {
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [checked, setChecked] = useState(false);
  const total = lines.filter((l) => l.risk).length;
  const found = lines.filter((l, i) => l.risk && picked.has(i)).length;
  const wrong = lines.filter((l, i) => !l.risk && picked.has(i)).length;

  const toggle = (i: number) => {
    setChecked(false);
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };

  return (
    <div className="not-prose rounded-xl border border-border bg-card p-4 space-y-3">
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <p className="text-sm text-muted-foreground">{intro}</p>
      <ol className="rounded-lg border border-border bg-background font-mono text-xs overflow-x-auto">
        {lines.map((line, i) => {
          const isPicked = picked.has(i);
          const state = !checked
            ? null
            : line.risk
              ? isPicked
                ? "found"
                : "missed"
              : isPicked
                ? "wrong"
                : null;
          return (
            <li key={i} className="border-b border-border last:border-b-0">
              <button
                type="button"
                aria-pressed={isPicked}
                onClick={() => toggle(i)}
                className={`flex w-full items-start gap-2 px-2 py-1 text-left transition-colors duration-150 ${
                  isPicked ? "bg-primary/10" : "hover:bg-muted"
                }`}
              >
                <span className="w-6 shrink-0 select-none text-right text-muted-foreground">
                  {i + 1}
                </span>
                <span className="whitespace-pre text-foreground">
                  {line.text || " "}
                </span>
                {isPicked && !checked && (
                  <span className="ml-auto shrink-0 text-primary">選択中</span>
                )}
              </button>
              {state && (
                <p className="flex items-start gap-1.5 px-2 pb-2 pl-10 font-sans text-xs text-foreground">
                  {state === "found" && (
                    <CheckCircle2
                      size={14}
                      className="mt-0.5 shrink-0 text-emerald-700 dark:text-emerald-300"
                      aria-hidden="true"
                    />
                  )}
                  {state === "missed" && (
                    <CircleDashed
                      size={14}
                      className="mt-0.5 shrink-0 text-amber-700 dark:text-amber-300"
                      aria-hidden="true"
                    />
                  )}
                  {state === "wrong" && (
                    <XCircle
                      size={14}
                      className="mt-0.5 shrink-0 text-red-700 dark:text-red-300"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    <strong>
                      {state === "found"
                        ? "見つけた: "
                        : state === "missed"
                          ? "見落とし: "
                          : "問題なし: "}
                    </strong>
                    {line.risk ?? "この行には、ここで扱う問題はありません"}
                  </span>
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setChecked(true)}
          className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          答え合わせ
        </button>
        <button
          type="button"
          onClick={() => {
            setPicked(new Set());
            setChecked(false);
          }}
          className="rounded-md border border-border bg-background px-3 py-1.5 text-sm text-foreground hover:border-primary"
        >
          選択を消す
        </button>
        {checked && (
          <p className="text-sm text-foreground" role="status">
            問題のある{total}行のうち{found}行を見つけた
            {wrong > 0 ? `（問題のない行を${wrong}行選んだ）` : ""}
          </p>
        )}
      </div>
    </div>
  );
}

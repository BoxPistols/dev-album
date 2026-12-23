import { useState } from "react";
import { CheckCircle2, CircleDashed, CircleMinus, Link2 } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import Verdict from "@/features/course/ui/Verdict";
import { EXAMPLES, WAYS, traceDiscover } from "./trace";

const ITEMS = EXAMPLES.map((value) => ({ label: value.label, value }));

/** サイトのURLから、フィードを探す順番を見る */
export default function DiscoverLab() {
  const [example, setExample] = useState(EXAMPLES[0]);
  const attempts = traceDiscover(example);
  const found = attempts.find((attempt) => attempt.ok);
  const last = attempts[attempts.length - 1].way;

  return (
    <LabFrame
      title="フィードを探す順番"
      hint="サイトの種類を選ぶと、どこまで探して見つかるかが変わります。見つかったところで止まります。"
    >
      <Choices
        label="サイトの種類"
        items={ITEMS}
        value={example}
        onPick={setExample}
      />
      <p className="flex items-center gap-2 break-all rounded-lg border border-border bg-card p-3 text-sm text-foreground">
        <Link2 size={16} aria-hidden="true" className="shrink-0 text-primary" />
        画面で入れたURL: {example.address}
      </p>
      <ol className="space-y-2">
        {WAYS.map((text, i) => {
          const tried = attempts.filter((attempt) => attempt.way === i + 1);
          const ok = tried.some((attempt) => attempt.ok);
          const Icon = ok
            ? CheckCircle2
            : i + 1 <= last
              ? CircleMinus
              : CircleDashed;
          return (
            <li
              key={text}
              className={`rounded-lg border bg-card p-3 text-sm ${
                ok
                  ? "border-primary text-foreground"
                  : "border-border text-muted-foreground"
              }`}
            >
              <p className={`flex items-center gap-2 ${ok ? "font-bold" : ""}`}>
                <Icon
                  size={16}
                  aria-hidden="true"
                  className={`shrink-0 ${ok ? "text-primary" : ""}`}
                />
                {i + 1}. {text}
              </p>
              {tried.length > 0 ? (
                <ul className="mt-1.5 space-y-1 pl-6 text-xs">
                  {tried.map((attempt) => (
                    <li
                      key={attempt.url}
                      className={attempt.ok ? "font-bold" : ""}
                    >
                      <span className="break-all font-mono">{attempt.url}</span>{" "}
                      {attempt.text}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 pl-6 text-xs">
                  {i + 1 > last ? "ここまで探さない" : "リンクは無かった"}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <div role="status">
        {found ? (
          <Verdict ok>{found.url}を足す</Verdict>
        ) : (
          <Verdict ok={false}>
            このサイトのフィードは見つかりませんでした
          </Verdict>
        )}
      </div>
    </LabFrame>
  );
}

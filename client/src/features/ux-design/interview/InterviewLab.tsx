import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import UxLab from "../ui/UxLab";
import {
  LIMIT,
  QUESTIONS,
  STYLE_LABEL,
  eventsOf,
  type Question,
} from "./script";

/** 質問を選んで架空の参加者に聞き、返事に入る出来事の数を比べる */
export default function InterviewLab() {
  const [asked, setAsked] = useState<readonly Question[]>([]);
  const logRef = useRef<HTMLDivElement>(null);
  const events = eventsOf(asked);
  const left = LIMIT - asked.length;

  // 会話の欄は高さを固定しているので、新しい返事が見える所まで送る
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [asked]);

  return (
    <UxLab
      title="質問を4つ選んで、話を聞く"
      hint="宅配アプリを使う人に、4つだけ聞けます。質問を押すと返事が返り、そこから分かった出来事が、下の欄に溜まります。"
      missions={[
        {
          text: "はい・いいえで答えられる質問をして、返事に出来事が入らないのを見る",
          met: asked.some(({ style }) => style === "yesno"),
        },
        {
          text: "4つの質問で、出来事を3つ以上集める",
          met: events.length >= 3,
        },
        {
          text: "アプリの外でしている工夫を、1つ聞き出す",
          met: asked.some(({ id }) => id === "forget"),
        },
      ]}
      note="参加者と返事は作例で、同じ質問にはいつも同じ返事をします。実際は、返事を受けて「そのあとは？」と続けて聞きます。"
    >
      <div className="grid gap-4 @xl:grid-cols-2">
        <div
          ref={logRef}
          role="log"
          aria-label="会話"
          tabIndex={0}
          className="h-64 space-y-3 @xl:h-full @xl:max-h-[36rem] overflow-y-auto rounded-lg border border-border bg-background p-3 text-sm leading-relaxed text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {asked.length === 0 && (
            <p className="text-muted-foreground">
              質問を押すと、ここに返事が出ます。
            </p>
          )}
          {asked.map(({ id, text, style, reply }) => (
            <div key={id} className="space-y-1.5">
              <p className="ml-8 rounded-lg bg-primary/10 px-3 py-2">
                {text}
                <span className="block text-xs text-muted-foreground">
                  {STYLE_LABEL[style]}質問
                </span>
              </p>
              <p className="mr-8 rounded-lg border border-border bg-card px-3 py-2">
                {reply}
              </p>
            </div>
          ))}
        </div>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">
            {left > 0
              ? `質問（あと${left}つ聞けます）`
              : "質問（聞ける数を使い切りました）"}
          </p>
          <ul className="grid gap-2">
            {QUESTIONS.map((question) => {
              const done = asked.includes(question);
              return (
                <li key={question.id}>
                  <button
                    type="button"
                    aria-disabled={done || left === 0}
                    onClick={() => {
                      if (!done && left > 0) setAsked([...asked, question]);
                    }}
                    className="flex min-h-14 w-full items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-left text-sm text-foreground aria-disabled:cursor-not-allowed aria-disabled:border-dashed aria-disabled:bg-muted aria-disabled:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    {question.text}
                    {done && <span className="shrink-0 text-xs">聞いた</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <div className="flex min-h-48 flex-col rounded-lg border border-border bg-card p-3">
        <p className="text-xs text-muted-foreground">
          分かった出来事（{events.length}）
        </p>
        <ul className="mt-2 flex-1 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-foreground">
          {events.map((event) => (
            <li key={event}>{event}</li>
          ))}
        </ul>
        <p className="mt-2 min-h-16 text-sm leading-relaxed text-foreground">
          {left === 0 &&
            (events.length >= 3
              ? "実際にあった1回を聞くと、画面の外の出来事まで話に出てきます。"
              : "返事はもらえましたが、次に何を直すかを決める材料は少なめです。質問を選び直してみます。")}
        </p>
        <button
          type="button"
          onClick={() => setAsked([])}
          className={`${SECONDARY_BUTTON} self-start`}
        >
          <RotateCcw size={16} aria-hidden="true" />
          もう一度聞く
        </button>
      </div>
    </UxLab>
  );
}

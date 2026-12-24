import { useState, type FormEvent } from "react";
import { CheckCircle2, Circle, Plus } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import TextField from "@/features/course/ui/TextField";
import { SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import RangeField from "../ui/RangeField";
import Stats from "../ui/Stats";
import UxLab from "../ui/UxLab";
import { CHALLENGES, WIDTHS, summarize, type Challenge } from "./questions";

/** 問いの幅を動かし、出てくる案の数と散り方を比べる */
export default function HmwLab() {
  const [challenge, setChallenge] = useState<Challenge>(CHALLENGES[0]);
  const [width, setWidth] = useState(0);
  const [draft, setDraft] = useState("");
  /** 読者が足した案。問いの文ごとに分ける */
  const [added, setAdded] = useState<Record<string, readonly string[]>>({});
  const question = challenge.questions[width];
  const mine = added[question.text] ?? [];
  const { ideas, topics, helps } = summarize(question);

  const add = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setAdded({ ...added, [question.text]: [...mine, text] });
    setDraft("");
  };

  return (
    <UxLab
      title="問いの幅を動かして、案の出方を比べる"
      hint="同じ課題でも、問いの立て方で出てくる案が変わります。つまみで問いを広げたり狭めたりします。"
      missions={[
        {
          text: "4つの案が、全部「元の課題に効く」問いの幅を見つける",
          met: helps === ideas && topics === ideas,
        },
        {
          text: "いちばん広い問いにして、元の課題から離れた案が増えるのを見る",
          met: width === 2,
        },
        {
          text: "「ちょうどよい」問いに、自分の案を1つ足す",
          met: CHALLENGES.some(
            ({ questions }) => (added[questions[1].text] ?? []).length > 0,
          ),
        },
      ]}
      note="案は、問いごとに用意した作例です。幅が3段階に決まっているわけではなく、問いを何通りか書いて比べるのが、実際の進め方です。"
    >
      <Choices
        label="課題"
        showLabel
        items={CHALLENGES.map((value) => ({ label: value.label, value }))}
        value={challenge}
        onPick={setChallenge}
      />
      <p className="text-sm leading-relaxed text-foreground">
        元の課題: {challenge.problem}
      </p>
      <RangeField
        label="問いの幅"
        value={width}
        min={0}
        max={WIDTHS.length - 1}
        format={(v) => WIDTHS[v]}
        onChange={setWidth}
      />
      <div className="rounded-lg border border-border bg-card p-3">
        <p className="text-xs text-muted-foreground">How might we</p>
        <p
          role="status"
          className="min-h-14 text-base font-bold leading-relaxed text-foreground"
        >
          {question.text}
        </p>
        <ul className="mt-2 min-h-44 space-y-2 text-sm text-foreground">
          {question.ideas.map(({ text, topic, helps: good }) => (
            <li key={text} className="flex items-start gap-2">
              {good ? (
                <CheckCircle2
                  size={16}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-emerald-700 dark:text-emerald-300"
                />
              ) : (
                <Circle
                  size={16}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-muted-foreground"
                />
              )}
              <span className="min-w-0 flex-1">
                {text}
                <span className="block text-xs text-muted-foreground">
                  {topic}・{good ? "元の課題に効く" : "元の課題から離れている"}
                </span>
              </span>
            </li>
          ))}
          {mine.map((text, i) => (
            <li key={i} className="flex items-start gap-2">
              <Plus
                size={16}
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-primary"
              />
              <span className="min-w-0 flex-1 break-words">
                {text}
                <span className="block text-xs text-muted-foreground">
                  あなたの案
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <form onSubmit={add} className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <TextField
            label="この問いに、自分の案を足す"
            value={draft}
            onChange={setDraft}
          />
        </div>
        <button type="submit" className={SECONDARY_BUTTON}>
          足す
        </button>
      </form>
      <Stats
        items={[
          { label: "例に出た案", value: `${ideas}個` },
          { label: "話題の種類", value: `${topics}種類` },
          { label: "元の課題に効く案", value: `${helps} / ${ideas}` },
        ]}
      />
    </UxLab>
  );
}

import { useState } from "react";
import { BookOpenCheck, ChevronRight, Sparkles } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import StepControls from "@/features/course/ui/StepControls";
import Verdict from "@/features/course/ui/Verdict";
import { SEEN, TITLES, tracePickNew } from "./seen";

const FIRST = { titles: TITLES, seen: SEEN };
const CASES = [
  { label: "前に1件見た", value: FIRST },
  {
    label: "もう一度動かす",
    value: { titles: TITLES, seen: [...SEEN, ...TITLES.slice(0, 2)] },
  },
  {
    label: "同じ記事が2回並ぶ",
    value: { titles: [TITLES[0], TITLES[0], TITLES[2]], seen: SEEN },
  },
];

function Box({
  icon: Icon,
  title,
  items,
}: {
  icon: typeof Sparkles;
  title: string;
  items: string[];
}) {
  return (
    <div className="min-w-0 rounded-lg border border-border bg-card p-3">
      <p className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon size={14} aria-hidden="true" className="text-primary" />
        {title}
      </p>
      <ul className="min-h-18 space-y-1 text-sm text-foreground">
        {items.length === 0 && (
          <li className="text-muted-foreground">（空）</li>
        )}
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

/** pickNewが、記事を1つずつ調べる様子を見る */
export default function SeenTracer() {
  const [input, setInput] = useState(FIRST);
  const [index, setIndex] = useState(0);
  const { titles, seen } = input;
  const step = tracePickNew(titles, seen)[index];

  return (
    <LabFrame
      title="前に見た記事を除く"
      hint="「次の記事へ」を押すと、1件ずつ調べます。まだ見ていない記事だけが、右に残ります。"
    >
      <Choices
        items={CASES}
        value={input}
        onPick={(value) => {
          setInput(value);
          setIndex(0);
        }}
      />
      <ol aria-label="今回読んだ記事" className="space-y-1">
        {titles.map((title, i) => (
          <li
            key={i}
            aria-current={i === index ? "step" : undefined}
            className={`flex min-h-9 items-center gap-1 rounded-lg border bg-card px-2 text-sm ${
              i === index
                ? "border-primary font-bold text-foreground"
                : "border-border text-muted-foreground"
            }`}
          >
            <ChevronRight
              size={16}
              aria-hidden="true"
              className={`shrink-0 text-primary ${i === index ? "" : "invisible"}`}
            />
            {title}
          </li>
        ))}
      </ol>
      <div role="status">
        <Verdict ok={!step.known} icon={step.known ? BookOpenCheck : Sparkles}>
          {step.known
            ? "seenに入っている。飛ばす"
            : "seenに無い。新しい記事として足す"}
        </Verdict>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Box
          icon={BookOpenCheck}
          title="seen（見た記事のマップ）"
          items={step.seen}
        />
        <Box
          icon={Sparkles}
          title="fresh（新しい記事のスライス）"
          items={step.fresh}
        />
      </div>
      <StepControls
        index={index}
        count={titles.length}
        onChange={setIndex}
        nextLabel="次の記事へ"
      />
    </LabFrame>
  );
}

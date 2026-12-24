import { useState } from "react";
import Finding from "../ui/Finding";
import RangeField from "../ui/RangeField";
import UxLab from "../ui/UxLab";
import { IDEAS, MAX_IDEAS, MAX_VOICES, PROBLEMS, VOICES, run } from "./story";

const WIDTH = 140;
const HEIGHT = 120;

/** 広げた幅だけ、縦に膨らむひし形。薄い線は、いちばん広げたときの形 */
function Diamond({
  x,
  open,
  active,
}: {
  x: number;
  open: number;
  active: boolean;
}) {
  const shape = (ratio: number) => {
    const half = (ratio * HEIGHT) / 2;
    const middle = HEIGHT / 2;
    return `M${x} ${middle} L${x + WIDTH / 2} ${middle - half} L${x + WIDTH} ${middle} L${x + WIDTH / 2} ${middle + half} Z`;
  };
  return (
    <>
      <path
        d={shape(1)}
        fill="none"
        stroke="currentColor"
        strokeDasharray="4 4"
        className="text-muted-foreground"
      />
      <path
        d={shape(open)}
        stroke="currentColor"
        strokeWidth={2}
        className={
          active
            ? "fill-primary/10 text-primary"
            : "fill-muted text-muted-foreground"
        }
      />
    </>
  );
}

/** 声の数と案の数を動かし、2つのひし形の広さと結果の関係を見る */
export default function DiamondLab() {
  const [voices, setVoices] = useState(1);
  const [ideas, setIdeas] = useState(1);
  const { problem, best } = run(voices, ideas);
  const rightProblem = problem === "slots";

  return (
    <UxLab
      title="2つのひし形を、自分で広げてみる"
      hint="陶芸の体験教室で、予約が伸びない理由を調べて直します。聞く人数と、出す案の数を動かすと、最後に予約まで着いた人数が変わります。"
      missions={[
        {
          text: "1人にだけ聞いて、案を6つ出す（後半だけを広げる）",
          met: voices === 1 && ideas === MAX_IDEAS,
        },
        {
          text: "5人以上に聞いて、案は1つで終える（前半だけを広げる）",
          met: voices >= 5 && ideas === 1,
        },
        {
          text: "10人中9人が予約まで着く組を見つける",
          met: best.reached >= 9,
        },
      ]}
      note="人の声も、試作の結果の人数も作例です。実際は、声の数だけで課題を決めるのではなく、どのくらい困っているかも合わせて見ます。"
    >
      <div className="grid gap-4 @lg:grid-cols-2">
        <RangeField
          label="話を聞く人数（発見）"
          value={voices}
          min={1}
          max={MAX_VOICES}
          format={(v) => `${v}人`}
          onChange={setVoices}
        />
        <RangeField
          label="出す案の数（展開）"
          value={ideas}
          min={1}
          max={MAX_IDEAS}
          format={(v) => `${v}案`}
          onChange={setIdeas}
        />
      </div>
      <div className="rounded-lg border border-border bg-card p-3">
        <svg
          viewBox={`-2 -2 ${WIDTH * 2 + 4} ${HEIGHT + 4}`}
          aria-hidden="true"
          className="mx-auto w-full max-w-md"
        >
          <Diamond x={0} open={voices / MAX_VOICES} active={rightProblem} />
          <Diamond
            x={WIDTH}
            open={ideas / MAX_IDEAS}
            active={best.reached >= 9}
          />
        </svg>
        <div className="mx-auto mt-2 grid max-w-md grid-cols-2 gap-2 text-center text-xs leading-relaxed text-foreground">
          <p>
            <span className="block text-muted-foreground">絞った課題</span>
            <strong className="block min-h-10 text-sm">
              {PROBLEMS[problem]}
            </strong>
          </p>
          <p>
            <span className="block text-muted-foreground">選んだ案</span>
            <strong className="block min-h-10 text-sm">{best.text}</strong>
          </p>
        </div>
      </div>
      <div role="status" className="min-h-16">
        <Finding reached={best.reached >= 9}>
          試作で予約まで着いた人: 10人中{best.reached}人。
          {best.reached >= 9
            ? "課題も案も、広げてから絞れている"
            : rightProblem
              ? "課題は合っている。案を増やすと、もっと良い案が見つかる"
              : "いちばん多く困っていることに、まだ出会っていない。案を増やしても4人で止まる"}
        </Finding>
      </div>
      <div className="grid gap-4 @lg:grid-cols-2">
        <div
          tabIndex={0}
          role="group"
          aria-label="聞いた声"
          className="h-44 overflow-y-auto rounded-lg border border-border bg-card p-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <p className="mb-2 text-xs text-muted-foreground">
            聞いた声（{voices}人）
          </p>
          <ul className="space-y-1.5 text-sm leading-relaxed text-foreground">
            {VOICES.slice(0, voices).map(({ text, problem: about }) => (
              <li key={text}>
                「{text}」
                <span className="text-xs text-muted-foreground">
                  {PROBLEMS[about]}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div
          tabIndex={0}
          role="group"
          aria-label="試した案"
          className="h-44 overflow-y-auto rounded-lg border border-border bg-card p-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <p className="mb-2 text-xs text-muted-foreground">
            試した案と、予約まで着いた人数
          </p>
          <ul className="space-y-1.5 text-sm text-foreground">
            {IDEAS[problem].slice(0, ideas).map(({ text, reached }) => (
              <li key={text} className="flex justify-between gap-3">
                <span>{text}</span>
                <span className="shrink-0 tabular-nums">{reached}人</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </UxLab>
  );
}

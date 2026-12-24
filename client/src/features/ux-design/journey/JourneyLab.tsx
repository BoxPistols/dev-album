import { useState } from "react";
import Choices from "@/features/course/ui/Choices";
import RangeField from "../ui/RangeField";
import Stats from "../ui/Stats";
import UxLab from "../ui/UxLab";
import {
  FEELING,
  FIXES,
  MAX,
  MIN,
  SCENES,
  applyFix,
  readCurve,
  type Fix,
  type Scores,
} from "./scenes";

/** 場面の中央の横位置と、点の縦位置（%） */
const at = (scene: number, score: number) => ({
  x: ((scene + 0.5) / SCENES.length) * 100,
  y: 10 + ((MAX - score) / (MAX - MIN)) * 80,
});

const lineOf = (scores: Scores) =>
  scores
    .map((score, i) => {
      const { x, y } = at(i, score);
      return `${x},${y}`;
    })
    .join(" ");

const signed = (value: number) =>
  `${value > 0 ? "+" : ""}${Number.isInteger(value) ? value : value.toFixed(1)}`;

/** 感情の曲線と、場面を選ぶボタン。打ち手のあとの線を、破線で重ねる */
function Curve({
  before,
  after,
  scene,
  onSelect,
}: {
  before: Scores;
  after: Scores;
  scene: number;
  onSelect: (scene: number) => void;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-2">
      <div
        aria-hidden="true"
        className="relative h-40 text-xs text-muted-foreground"
      >
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          <line
            x1="0"
            x2="100"
            y1="50"
            y2="50"
            stroke="currentColor"
            strokeDasharray="2 4"
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            points={lineOf(before)}
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
            vectorEffect="non-scaling-stroke"
            className="text-primary"
          />
          <polyline
            points={lineOf(after)}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeDasharray="6 4"
            vectorEffect="non-scaling-stroke"
            className="text-foreground"
          />
        </svg>
        <span className="absolute left-0 top-0">良い</span>
        <span className="absolute bottom-0 left-0">悪い</span>
        {before.map((score, i) => {
          const { x, y } = at(i, score);
          return (
            <span
              key={SCENES[i].phase}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary ${i === scene ? "h-4 w-4 ring-2 ring-primary ring-offset-2 ring-offset-card" : "h-3 w-3"}`}
              style={{ left: `${x}%`, top: `${y}%` }}
            />
          );
        })}
      </div>
      <div
        role="group"
        aria-label="場面"
        className="mt-1 grid grid-cols-5 gap-1 text-center text-sm text-foreground"
      >
        {SCENES.map(({ phase }, i) => (
          <button
            key={phase}
            type="button"
            aria-pressed={i === scene}
            onClick={() => onSelect(i)}
            className="min-h-14 rounded-lg border border-border bg-card focus:outline-none focus-visible:ring-2 focus-visible:ring-primary aria-pressed:border-2 aria-pressed:border-primary aria-pressed:font-bold"
          >
            {phase}
            <span className="block whitespace-nowrap text-xs font-normal tabular-nums text-muted-foreground">
              {signed(before[i])}
              {after[i] !== before[i] && `→${signed(after[i])}`}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** 声を読んで感情の曲線を置き、打ち手で谷がどう変わるかを見る */
export default function JourneyLab() {
  const [scores, setScores] = useState<Scores>(SCENES.map(() => 0));
  const [moved, setMoved] = useState<ReadonlySet<number>>(new Set());
  const [fix, setFix] = useState<Fix | null>(null);
  const [scene, setScene] = useState(0);
  const current = SCENES[scene];
  const fixed = applyFix(scores, fix);
  const before = readCurve(scores);
  const after = readCurve(fixed);

  return (
    <UxLab
      title="声を読んで、感情の曲線を描く"
      hint="場面を押すと、そのときの行動と声が出ます。つまみで気持ちの点を付けると、線がつながります。曲線ができたら、打ち手を1つ選んで谷の変化を見ます。"
      missions={[
        {
          text: "声を読んで、3つ以上の場面に点を付ける",
          met: moved.size >= 3,
        },
        {
          text: "いちばん低い場面が上がる打ち手を選ぶ",
          met: fix !== null && after.lowest > before.lowest,
        },
        {
          text: "平均は上がるのに、いちばん低い場面が変わらない打ち手を見つける",
          met:
            fix !== null &&
            after.average > before.average &&
            after.lowest === before.lowest &&
            before.lowest < 0,
        },
      ]}
      note="声も、打ち手で上がる点も作例です。点の付け方に正解はありません。何人かで別々に付けて、ずれた場面を話し合う使い方もできます。"
    >
      <Curve before={scores} after={fixed} scene={scene} onSelect={setScene} />
      <div className="min-h-36 rounded-lg border border-border bg-card p-3">
        <p className="text-xs text-muted-foreground">
          {current.phase}: {current.did}
        </p>
        <p className="mb-3 mt-1 min-h-12 text-base leading-relaxed text-foreground">
          「{current.said}」
        </p>
        <RangeField
          label={`${current.phase}の気持ち`}
          value={scores[scene]}
          min={MIN}
          max={MAX}
          format={(v) => `${signed(v)} ${FEELING[v]}`}
          onChange={(value) => {
            setScores(scores.map((s, i) => (i === scene ? value : s)));
            setMoved(new Set([...moved, scene]));
          }}
        />
      </div>
      <Choices<Fix | null>
        label="今月できる打ち手は1つ（破線が、打ち手のあとの曲線）"
        showLabel
        items={[
          { label: "まだ選ばない", value: null },
          ...FIXES.map((value) => ({ label: value.label, value })),
        ]}
        value={fix}
        onPick={setFix}
      />
      <Stats
        items={[
          {
            label: "平均",
            value: signed(before.average),
            sub: fix ? `打ち手のあと ${signed(after.average)}` : undefined,
          },
          {
            label: "いちばん低い場面",
            value: signed(before.lowest),
            sub: fix ? `打ち手のあと ${signed(after.lowest)}` : undefined,
          },
          {
            label: "いちばん大きな下がり方",
            value: String(before.steepest),
            sub: before.steepestAt ?? "下がる場面なし",
          },
        ]}
      />
      <p
        role="status"
        className="min-h-12 text-sm leading-relaxed text-foreground"
      >
        {before.lowest >= 0
          ? "谷のある曲線になると、ここに読み取りが出ます。"
          : `平均は${signed(before.average)}ですが、${before.lowestPhases.join("と")}は${signed(before.lowest)}です。`}
        {before.lowest < 0 &&
          fix &&
          (after.lowest > before.lowest
            ? `打ち手のあと、いちばん低いのは${after.lowestPhases.join("と")}の${signed(after.lowest)}です。`
            : "この打ち手では、いちばん低い場面は変わりません。")}
      </p>
    </UxLab>
  );
}

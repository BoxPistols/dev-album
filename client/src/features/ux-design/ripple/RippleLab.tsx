import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  RotateCcw,
  type LucideIcon,
} from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import UxLab from "../ui/UxLab";
import {
  NEW_COLORS,
  OLD,
  PARTS,
  START,
  allRight,
  changeToken,
  fixOne,
  needsHand,
  replaceAll,
  stateOf,
  type Paint,
  type PartState,
  type Way,
} from "./parts";

const WAYS: { label: string; value: Way }[] = [
  { label: "色を直書き", value: "direct" },
  { label: "トークンで参照", value: "token" },
];

const STATE: Record<PartState, { icon: LucideIcon; label: string }> = {
  waiting: { icon: Circle, label: "変更の前" },
  right: { icon: CheckCircle2, label: "正しい色" },
  left: { icon: AlertTriangle, label: "古い色が残った" },
  spilled: { icon: AlertTriangle, label: "変えたくない所まで変わった" },
};

/** グラフの棒の高さ（%）。水曜だけに、部品としての色が付く */
const BARS = [
  { day: "月", height: 45 },
  { day: "火", height: 60 },
  { day: "水", height: 100 },
  { day: "木", height: 70 },
] as const;

/** 5つの部品が入った、小さな予約画面。白い面に、直書きの色で描く */
function Screen({ colors }: { colors: Paint["colors"] }) {
  return (
    <div
      aria-hidden="true"
      className="space-y-3 self-start rounded-lg border border-border p-4 text-sm"
      style={{ backgroundColor: "#FFFFFF", color: "#18181B" }}
    >
      <div className="flex items-center gap-4">
        <span
          className="border-b-4 pb-1 font-bold"
          style={{ borderColor: colors.tab }}
        >
          予約
        </span>
        <span className="pb-1">履歴</span>
        <span
          className="ml-auto rounded-full px-2.5 py-1 text-xs font-bold"
          style={{ backgroundColor: colors.badge, color: "#FFFFFF" }}
        >
          残り2席
        </span>
      </div>
      <div className="flex h-20 items-end gap-3">
        {BARS.map(({ day, height }) => (
          <span key={day} className="flex h-full flex-1 flex-col justify-end">
            <span
              className="rounded-t"
              style={{
                height: `${height * 0.75}%`,
                backgroundColor: day === "水" ? colors.chart : "#A1A1AA",
              }}
            />
            <span className="text-center text-xs">{day}</span>
          </span>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <span
          className="rounded-lg px-4 py-2 font-bold"
          style={{ backgroundColor: colors.button, color: "#FFFFFF" }}
        >
          予約する
        </span>
        <span
          className="underline underline-offset-4"
          style={{ color: colors.link }}
        >
          場所を見る
        </span>
      </div>
    </div>
  );
}

/** ブランドの色を変える仕事を、直書きとトークンの両方で行う */
export default function RippleLab() {
  const [way, setWay] = useState<Way>("direct");
  const [next, setNext] = useState<string>(NEW_COLORS[0].value);
  const [paint, setPaint] = useState(START);
  /** 終わったときの操作の回数を、やり方ごとに残す */
  const [finished, setFinished] = useState<Partial<Record<Way, number>>>({});
  const done = allRight(paint, next);

  const apply = (changed: Paint) => {
    setPaint(changed);
    if (allRight(changed, next)) {
      setFinished((prev) => ({ ...prev, [way]: changed.operations }));
    }
  };
  const restart = (change: () => void) => {
    change();
    setPaint(START);
  };
  const wrong = PARTS.filter((part) =>
    ["left", "spilled"].includes(stateOf(paint, part, next)),
  ).length;

  return (
    <UxLab
      title="ブランドの青を、別の色に変える"
      hint="同じ画面を、色を直書きした場合と、トークンで参照した場合で変えてみます。変えるのは、グラフの「水曜」を除く4か所です。"
      missions={[
        {
          text: "直書きのまま一括で置き換え、うまくいかなかった3か所を見つける",
          met: way === "direct" && paint.operations > 0,
        },
        {
          text: "残りを1か所ずつ直して、全部を正しい色にする",
          met: finished.direct !== undefined,
        },
        {
          text: "同じ仕事をトークンで行い、操作の回数を比べる",
          met: finished.token !== undefined,
        },
      ]}
      note="残りの3か所は、実際の置き換えで起きる3つの型です。書き方の違い、わずかに違う値、たまたま同じ色の別の用途です。"
    >
      <div className="grid gap-4 @xl:grid-cols-2">
        <Choices
          label="色の書き方"
          showLabel
          items={WAYS}
          value={way}
          onPick={(value) => restart(() => setWay(value))}
        />
        <Choices<string>
          label="新しいブランドの色"
          showLabel
          items={NEW_COLORS}
          value={next}
          onPick={(value) => restart(() => setNext(value))}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-disabled={paint.operations > 0}
          onClick={() => {
            if (paint.operations > 0) return;
            apply(
              way === "direct" ? replaceAll(paint, next) : changeToken(next),
            );
          }}
          className={PRIMARY_BUTTON}
        >
          {way === "direct"
            ? `「${OLD}」を一括で置き換える`
            : "color/actionの値を変える"}
        </button>
        <button
          type="button"
          onClick={() => setPaint(START)}
          className={SECONDARY_BUTTON}
        >
          <RotateCcw size={16} aria-hidden="true" />
          変更の前に戻す
        </button>
      </div>
      <div className="grid gap-4 @2xl:grid-cols-2">
        <Screen colors={paint.colors} />
        <ul className="space-y-2">
          {PARTS.map((part) => {
            const state = stateOf(paint, part, next);
            const { icon: Icon, label } = STATE[state];
            const broken = state === "left" || state === "spilled";
            return (
              <li
                key={part.id}
                className="flex min-h-19 items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-sm text-foreground"
              >
                <span
                  aria-hidden="true"
                  className="h-6 w-6 shrink-0 rounded border border-border"
                  style={{ backgroundColor: paint.colors[part.id] }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block">{part.label}</span>
                  <code className="block font-mono text-xs text-muted-foreground">
                    {way === "direct"
                      ? part.written
                      : part.brand
                        ? "{color.action}"
                        : "{color.chart-wed}"}
                  </code>
                  <span className="mt-0.5 flex items-center gap-1 text-xs">
                    <Icon
                      size={16}
                      aria-hidden="true"
                      className={`shrink-0 ${
                        broken
                          ? "text-amber-700 dark:text-amber-300"
                          : state === "right"
                            ? "text-emerald-700 dark:text-emerald-300"
                            : "text-muted-foreground"
                      }`}
                    />
                    {label}
                  </span>
                </span>
                {/* 直したあともボタンを残す。消すと、キーボードの焦点も消える */}
                {way === "direct" &&
                  paint.operations > 0 &&
                  needsHand(part) && (
                    <button
                      type="button"
                      aria-disabled={!broken}
                      onClick={() =>
                        broken && apply(fixOne(paint, part.id, next))
                      }
                      className={`${SECONDARY_BUTTON} shrink-0`}
                    >
                      <span className="sr-only">{part.label}を</span>
                      {broken ? "直す" : "直した"}
                    </button>
                  )}
              </li>
            );
          })}
        </ul>
      </div>
      <p
        role="status"
        className="min-h-12 text-sm leading-relaxed text-foreground"
      >
        {paint.operations === 0
          ? "上のボタンで変更を始めます。"
          : done
            ? `${paint.operations}回の操作で、全部が正しい色になりました。`
            : `${paint.operations}回目の操作が終わり、直す所が${wrong}か所残っています。`}
        {finished.direct !== undefined &&
          finished.token !== undefined &&
          `直書きは${finished.direct}回、トークンは${finished.token}回です。画面が増えると、直書きの回数だけが増えます。`}
      </p>
    </UxLab>
  );
}

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import Finding from "../ui/Finding";
import RangeField from "../ui/RangeField";
import UxLab from "../ui/UxLab";
import { HOURS, READING, judge, visibleGaps, type Spacing } from "./spacing";

const INITIAL: Spacing = { inner: 12, outer: 12, leading: 1.5, size: 14 };
/** 帯の長さの基準。つまみを端まで動かしたときの間（px） */
const LONGEST = 48;

const px = (value: number) => `${Math.round(value)}px`;

/** 余白・行間・文字の大きさを動かし、まとまりの見え方を確かめる */
export default function GroupingLab() {
  const [spacing, setSpacing] = useState(INITIAL);
  const set = (change: Partial<Spacing>) =>
    setSpacing((prev) => ({ ...prev, ...change }));
  const gaps = visibleGaps(spacing);
  const { ratio, grouping } = judge(spacing);

  return (
    <UxLab
      title="余白を動かして、まとまりを作る"
      hint="営業時間のお知らせです。文字も色も変えずに、間の広さだけで、どの時間がどの名前のものかを伝えます。"
      missions={[
        {
          text: "3つの項目に分かれて見えるようにする（項目の間を、中の2倍以上にする）",
          met: grouping === "clear",
        },
        {
          text: "時間が、下の名前の組に見える状態を作る",
          met: grouping === "reversed",
        },
        {
          text: "項目の間を中より広くしたまま、行間を2.0倍まで広げて、比が下がるのを見る",
          // 項目の間と中が同じ広さなら、行間を広げても比は変わらない
          met: spacing.leading >= 2 && spacing.outer > spacing.inner,
        },
      ]}
      note="はっきり分かれる2倍という線は、この教材の目安です。文字の太さや色を変えても、まとまりの見え方は変わります。"
    >
      <div className="grid gap-4 @xl:grid-cols-2">
        <div className="h-96 overflow-hidden rounded-lg border border-border bg-background px-5 py-3">
          <p className="mb-2 text-xs text-muted-foreground">
            営業時間のお知らせ
          </p>
          <ul
            className="flex flex-col text-foreground"
            style={{
              gap: spacing.outer,
              fontSize: spacing.size,
              lineHeight: spacing.leading,
            }}
          >
            {HOURS.map(({ name, time }) => (
              <li key={name}>
                <p style={{ marginBottom: spacing.inner }}>{name}</p>
                <p>{time}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0 space-y-4">
          <div className="space-y-3 rounded-lg border border-border bg-card p-3">
            <p className="text-xs text-muted-foreground">
              目に見える間（余白に、行間の空きを足した長さ）
            </p>
            <dl className="space-y-1.5 text-sm text-foreground">
              {[
                { label: "項目の中", gap: gaps.inner },
                { label: "項目の間", gap: gaps.outer },
              ].map(({ label, gap }) => (
                <div key={label} className="flex items-center gap-3">
                  <dt className="w-16 shrink-0">{label}</dt>
                  <dd className="flex min-w-0 flex-1 items-center gap-2">
                    <span className="h-3 flex-1 rounded-full bg-muted">
                      <span
                        className="block h-3 rounded-full bg-primary"
                        style={{ width: `${(gap / LONGEST) * 100}%` }}
                      />
                    </span>
                    <span className="w-12 text-right tabular-nums">
                      {px(gap)}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
            <div role="status" className="min-h-16">
              <Finding reached={grouping === "clear"}>
                項目の間は、中の{ratio.toFixed(1)}倍。{READING[grouping]}
              </Finding>
            </div>
          </div>
          <div className="space-y-2">
            <RangeField
              label="項目の間の余白"
              value={spacing.outer}
              min={0}
              max={32}
              step={2}
              format={px}
              onChange={(outer) => set({ outer })}
            />
            <RangeField
              label="項目の中の余白（名前と時間の間）"
              value={spacing.inner}
              min={0}
              max={20}
              step={2}
              format={px}
              onChange={(inner) => set({ inner })}
            />
            <RangeField
              label="行間"
              value={spacing.leading}
              min={1.2}
              max={2}
              step={0.1}
              format={(v) => `${v.toFixed(1)}倍`}
              onChange={(leading) => set({ leading })}
            />
            <RangeField
              label="文字の大きさ"
              value={spacing.size}
              min={12}
              max={16}
              format={px}
              onChange={(size) => set({ size })}
            />
            <button
              type="button"
              onClick={() => setSpacing(INITIAL)}
              className={SECONDARY_BUTTON}
            >
              <RotateCcw size={16} aria-hidden="true" />
              最初の間に戻す
            </button>
          </div>
        </div>
      </div>
    </UxLab>
  );
}

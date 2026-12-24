import { useState } from "react";
import RangeField from "../ui/RangeField";
import UxLab from "../ui/UxLab";
import { foundRate, peopleFor } from "./model";

const TARGET = 0.8;
const percent = (value: number) => `${Math.round(value * 100)}%`;

/** 人数と、1人が問題に出会う割合を動かし、5人で足りる条件を見る */
export default function DiscoveryLab() {
  const [people, setPeople] = useState(3);
  const [rate, setRate] = useState(31);
  const found = foundRate(people, rate / 100);
  const filled = Math.round(found * 100);
  const needed = peopleFor(TARGET, rate / 100);

  return (
    <UxLab
      title="5人で足りるのは、どんなときか"
      hint="上のグラフの式を、そのまま動かせます。画面に100個の問題があるとして、塗った四角が、見つかる分です。"
      missions={[
        {
          text: "31%のまま人数を増やし、80%を超える人数を見つける",
          met: rate === 31 && found >= TARGET,
        },
        {
          text: "割合を10%に下げて、5人だと何個見つかるかを見る",
          met: rate <= 10 && people === 5,
        },
        {
          text: "割合が10%のまま、80個を超える人数を見つける",
          met: rate <= 10 && found >= TARGET,
        },
      ]}
      note="どの問題にも同じ割合で出会う、と仮定した計算です。実際は、出会いやすい問題と、めったに出会わない問題が混ざります。"
    >
      <div className="grid gap-4 @lg:grid-cols-2">
        <div className="space-y-3">
          <RangeField
            label="テストに参加する人数"
            value={people}
            min={1}
            max={20}
            format={(v) => `${v}人`}
            onChange={setPeople}
          />
          <RangeField
            label="1人が、1つの問題に出会う割合"
            value={rate}
            min={5}
            max={60}
            format={(v) => `${v}%`}
            onChange={setRate}
          />
          <p
            role="status"
            className="min-h-24 text-sm leading-relaxed text-foreground"
          >
            {people}人で見つかるのは
            <strong className="mx-1 text-2xl tabular-nums">
              {percent(found)}
            </strong>
            です。1人増やすと、あと
            {Math.round(foundRate(people + 1, rate / 100) * 100) - filled}
            ポイント増えます。80%を超えるには、{needed}人が要ります。
          </p>
        </div>
        <div
          aria-hidden="true"
          className="mx-auto grid w-full max-w-60 grid-cols-10 gap-1 self-start"
        >
          {Array.from({ length: 100 }, (_, i) => (
            <span
              key={i}
              className={`aspect-square rounded-sm border ${i < filled ? "border-primary bg-primary" : "border-muted-foreground/50 bg-card"}`}
            />
          ))}
        </div>
      </div>
    </UxLab>
  );
}

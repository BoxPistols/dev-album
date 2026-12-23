import { useState, type PointerEvent } from "react";
import { ChevronRight } from "lucide-react";
import type { StackGuide } from "./guides";
import { spread, usageOf, type Series } from "./trends";

const HEIGHT = 240;
/** 右端の名前どうしの、縦の間隔 */
const LABEL_GAP = 18;

function percent(value: number | null): string {
  return value === null ? "項目なし" : `${value.toFixed(1)}%`;
}

/** 値がある所だけをつないだ線。値の無い年は飛ばす */
function toPath(
  values: Series["values"],
  x: (i: number) => number,
  y: (v: number) => number,
) {
  return values
    .flatMap((value, i) => (value === null ? [] : [`${x(i)},${y(value)}`]))
    .map((point, i) => `${i === 0 ? "M" : "L"}${point}`)
    .join("");
}

/** 使用率の推移。先頭の技術だけに色を付け、ほかは灰色で比べる。年を選ぶと、その年の値を並べる */
export default function UsageChart({
  usage,
  caption,
}: {
  usage: NonNullable<StackGuide["usage"]>;
  caption: string;
}) {
  const { years, series } = usageOf(usage);
  const last = years.length - 1;
  const [picked, setPicked] = useState(last);

  const peak = Math.max(...series.flatMap((s) => s.values.map((v) => v ?? 0)));
  const top = Math.ceil(peak / 20) * 20;
  // 横は幅に合わせて伸び縮みさせるので、線だけをSVGにして、文字はHTMLで置く
  const x = (i: number) => (i / last) * 100;
  const y = (value: number) => HEIGHT - (value / top) * HEIGHT;
  const ends = series.map((s) => y(s.values[last] ?? 0));
  const labels = spread(ends, LABEL_GAP, HEIGHT - 4);
  const ticks = Array.from({ length: top / 20 + 1 }, (_, i) => i * 20);

  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const at = Math.round(((e.clientX - box.left) / box.width) * last);
    setPicked(Math.min(last, Math.max(0, at)));
  };

  return (
    <figure>
      <figcaption className="mb-4 text-sm font-bold text-foreground">
        {caption}
      </figcaption>
      <div aria-hidden="true" className="flex text-xs text-muted-foreground">
        <div className="relative w-9 shrink-0" style={{ height: HEIGHT }}>
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-2 -translate-y-1/2 tabular-nums"
              style={{ top: y(tick) }}
            >
              {tick}%
            </span>
          ))}
        </div>
        <div
          className="relative min-w-0 flex-1 touch-pan-y"
          style={{ height: HEIGHT }}
          onPointerMove={pick}
          onPointerDown={pick}
        >
          <svg
            viewBox={`0 0 100 ${HEIGHT}`}
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full overflow-visible"
          >
            {ticks.map((tick) => (
              <path
                key={tick}
                d={`M0,${y(tick)}H100`}
                vectorEffect="non-scaling-stroke"
                className="stroke-border"
              />
            ))}
            <path
              d={`M${x(picked)},0V${HEIGHT}`}
              vectorEffect="non-scaling-stroke"
              className="stroke-muted-foreground"
            />
            {/* 色を付ける線を最後に描いて、いちばん上に重ねる */}
            {series
              .map((s, i) => (
                <path
                  key={s.name}
                  d={toPath(s.values, x, y)}
                  fill="none"
                  strokeWidth={i === 0 ? 3 : 1.5}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  className={
                    i === 0 ? "stroke-primary" : "stroke-muted-foreground"
                  }
                />
              ))
              .reverse()}
          </svg>
          {series.map((s, i) => {
            const value = s.values[picked];
            return value === null ? null : (
              <span
                key={s.name}
                className={`absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card ${i === 0 ? "z-10 bg-primary" : "bg-muted-foreground"}`}
                style={{ left: `${x(picked)}%`, top: y(value) }}
              />
            );
          })}
        </div>
        <svg width={20} height={HEIGHT} className="shrink-0 overflow-visible">
          {ends.map((end, i) => (
            <path
              key={series[i].name}
              d={`M6,${end}L16,${labels[i]}`}
              className="stroke-muted-foreground"
            />
          ))}
        </svg>
        <div className="relative w-20 shrink-0" style={{ height: HEIGHT }}>
          {series.map((s, i) => (
            <span
              key={s.name}
              className={`absolute -translate-y-1/2 whitespace-nowrap ${i === 0 ? "font-bold text-foreground" : ""}`}
              style={{ top: labels[i] }}
            >
              {s.name}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-2 pl-9 pr-[6.25rem]">
        <input
          type="range"
          min={0}
          max={last}
          value={picked}
          onChange={(e) => setPicked(Number(e.target.value))}
          aria-label="年"
          aria-valuetext={`${years[picked]}年、${series[0].name} ${percent(series[0].values[picked])}`}
          className="-mx-2 block h-11 w-[calc(100%+1rem)] cursor-pointer accent-primary"
        />
      </div>
      <div
        aria-hidden="true"
        className="flex justify-between pl-9 pr-[6.25rem] text-xs tabular-nums text-muted-foreground"
      >
        <span>{years[0]}</span>
        <span>{years[last]}</span>
      </div>

      <div className="mt-4 rounded-lg bg-muted px-4 py-3">
        <p className="text-xs text-muted-foreground">
          <span className="font-bold text-foreground">{years[picked]}年</span>
          の調査での割合
        </p>
        <dl className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {series.map((s, i) => (
            <div key={s.name} className="flex items-baseline gap-1.5">
              <dt
                className={
                  i === 0
                    ? "font-bold text-foreground"
                    : "text-muted-foreground"
                }
              >
                {s.name}
              </dt>
              <dd className="font-bold tabular-nums text-foreground">
                {percent(s.values[picked])}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <details className="group mt-2 text-sm text-muted-foreground">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-sm text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
          <ChevronRight
            size={14}
            aria-hidden="true"
            className="shrink-0 transition-transform duration-150 group-open:rotate-90"
          />
          すべての年を表で見る
        </summary>
        <div
          className="overflow-x-auto rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          tabIndex={0}
          role="region"
          aria-label={`${caption}の表`}
        >
          <table className="w-full text-right text-xs tabular-nums">
            <thead>
              <tr>
                <th scope="col" className="py-2 pr-3 text-left">
                  年
                </th>
                {series.map((s) => (
                  <th key={s.name} scope="col" className="py-2 pl-3">
                    {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {years.map((year, i) => (
                <tr key={year} className="border-t border-border">
                  <th scope="row" className="py-2 pr-3 text-left font-medium">
                    {year}
                  </th>
                  {series.map((s) => (
                    <td key={s.name} className="py-2 pl-3 text-foreground">
                      {percent(s.values[i])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

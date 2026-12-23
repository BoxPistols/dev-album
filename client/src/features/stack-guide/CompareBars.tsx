/** 横棒で大きさを比べる。先頭の1本だけに色を付ける */
export default function CompareBars({
  caption,
  rows,
}: {
  caption: string;
  rows: readonly {
    name: string;
    /** 棒の長さ */
    size: number;
    /** 棒の横に出す値 */
    value: string;
    /** 値の元になった数 */
    detail?: string;
  }[];
}) {
  const longest = Math.max(...rows.map((row) => row.size));
  return (
    <figure>
      <figcaption className="mb-4 text-sm font-bold text-foreground">
        {caption}
      </figcaption>
      <dl className="space-y-4">
        {rows.map(({ name, size, value, detail }, i) => (
          <div key={name}>
            <dt
              className={`flex flex-wrap items-baseline justify-between gap-x-3 text-sm ${i === 0 ? "font-bold text-foreground" : "text-muted-foreground"}`}
            >
              {name}
              {detail && (
                <span className="text-xs font-normal tabular-nums text-muted-foreground">
                  {detail}
                </span>
              )}
            </dt>
            <dd className="mt-1 flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`h-3 min-w-1 rounded-r-sm ${i === 0 ? "bg-primary" : "bg-muted-foreground/60"}`}
                // 値の文字が入る分を残す
                style={{ width: `calc((100% - 7rem) * ${size / longest})` }}
              />
              <span className="whitespace-nowrap text-sm font-bold tabular-nums text-foreground">
                {value}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}

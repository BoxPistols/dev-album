export interface Stat {
  label: string;
  value: string;
  /** 値の読み方の補足 */
  sub?: string;
}

/** 操作の結果を、数値で並べる */
export default function Stats({ items }: { items: readonly Stat[] }) {
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-2">
      {items.map(({ label, value, sub }) => (
        <div
          key={label}
          className="min-w-0 break-words rounded-lg border border-border bg-card px-3 py-2"
        >
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="text-lg font-bold tabular-nums text-foreground">
            {value}
            {sub && (
              <span className="block text-xs font-normal text-muted-foreground">
                {sub}
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

import { ArrowRight } from "lucide-react";

/** スマホの幅で横に並べたときに、1行に入る文字の数 */
const FITS = 18;

/** いつも横に並べる */
const SIDE_BY_SIDE = {
  heads: "grid",
  row: "grid-cols-2",
  head: "sr-only",
  arrow: "",
};

/** 狭いところでは、上下に並べる */
const STACKED = {
  heads: "hidden @xl:grid",
  row: "@xl:grid-cols-2",
  head: "@xl:sr-only",
  arrow: "hidden @xl:block",
};

/** 左の書き方が、右の書き方に対応することを並べる */
export default function PairTable({
  heads,
  pairs,
}: {
  heads: readonly [string, string];
  pairs: readonly (readonly [string, string])[];
}) {
  const lines = pairs.flat().flatMap((code) => code.split("\n"));
  const style = lines.every((line) => line.length <= FITS)
    ? SIDE_BY_SIDE
    : STACKED;
  return (
    <div className="not-prose @container text-xs">
      <div
        aria-hidden="true"
        className={`mb-2 grid-cols-2 gap-3 px-3 font-medium text-muted-foreground ${style.heads}`}
      >
        {heads.map((head) => (
          <span key={head}>{head}</span>
        ))}
      </div>
      <ul className="space-y-2">
        {pairs.map((pair) => (
          <li
            key={pair[1]}
            className={`grid gap-3 rounded-lg border border-border bg-card p-3 ${style.row}`}
          >
            {pair.map((code, side) => (
              <div key={side} className="flex min-w-0 gap-2">
                {side === 1 && (
                  <ArrowRight
                    size={14}
                    aria-hidden="true"
                    className={`mt-0.5 shrink-0 text-primary ${style.arrow}`}
                  />
                )}
                <div className="min-w-0">
                  <p className={`mb-1 text-muted-foreground ${style.head}`}>
                    {heads[side]}
                  </p>
                  <pre
                    className={`whitespace-pre-wrap break-words ${side === 1 ? "font-bold text-foreground" : "text-muted-foreground"}`}
                  >
                    <code>{code}</code>
                  </pre>
                </div>
              </div>
            ))}
          </li>
        ))}
      </ul>
    </div>
  );
}

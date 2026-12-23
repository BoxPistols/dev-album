import { useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, ChevronRight } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import { DAY_NOTE, FIELDS, LINES, readRow, type Place } from "./row";

const EXAMPLES = LINES.map((cells) => ({ label: cells[1], value: cells }));

/** 「分けた列・矢印・Row」の3列の中の置き場所。toは、終わりの行 */
const at = (column: number, from: number, to = from): CSSProperties => ({
  gridColumn: column,
  gridRow: `${from} / ${to + 1}`,
});

/** 場所ごとの行。5行目と8行目は空けて、MonthとRowの枠の下の余白にする */
const LINE: Record<Place, number> = { year: 3, month: 4, shop: 6, yen: 7 };

/** 左の列の文字列。選んだ場所につながるものは、枠と字を変える */
function Cell({
  active,
  style,
  children,
}: {
  active: boolean;
  style: CSSProperties;
  children: ReactNode;
}) {
  return (
    <div
      style={style}
      className={`flex min-w-0 flex-col justify-center rounded-lg border bg-card px-2 py-1 font-mono text-xs text-foreground md:px-3 md:text-sm ${active ? "border-primary font-bold" : "border-border"}`}
    >
      {children}
    </div>
  );
}

function Arrow({ active, style }: { active: boolean; style: CSSProperties }) {
  return (
    <span
      aria-hidden="true"
      style={style}
      className={`flex items-center justify-center ${active ? "text-primary" : "text-muted-foreground"}`}
    >
      <ArrowRight size={16} className="md:hidden" />
      <span
        className={`ml-1 hidden flex-1 bg-current md:block ${active ? "h-0.5" : "h-px"}`}
      />
      <ChevronRight size={18} className="-ml-3 hidden shrink-0 md:block" />
    </span>
  );
}

/** 分けた3つの列が、Rowのどこに、どの型で入るかを見る */
export default function RowMapper() {
  const [cells, setCells] = useState(LINES[0]);
  const [field, setField] = useState(FIELDS[0]);
  const links = readRow(cells);
  const [year, month, day] = cells[0].split("/");
  const is = (place: Place) => field.place === place;
  const mark = (place: Place) =>
    is(place) ? "rounded bg-primary/10 font-bold" : "font-normal";
  const { from, to } = links[field.place];

  return (
    <LabFrame
      title="3つの文字列を、1つのRowにする"
      hint="Rowの中の場所を押すと、どの文字列から来るかと、その型にした理由が分かります。"
    >
      <Choices items={EXAMPLES} value={cells} onPick={setCells} />

      <div className="grid grid-cols-[minmax(0,5fr)_1.5rem_minmax(0,8fr)] gap-y-2 md:grid-cols-[minmax(0,2fr)_4rem_minmax(0,3fr)]">
        <div
          aria-hidden="true"
          style={at(3, 1, 8)}
          className="rounded-xl border border-border bg-card"
        />
        <div
          aria-hidden="true"
          style={at(3, 2, 5)}
          className="mx-2 rounded-lg border border-border bg-muted"
        />

        <p style={at(1, 1)} className="self-end text-xs text-muted-foreground">
          分けた列
        </p>
        <Cell style={at(1, 2, 5)} active={is("year") || is("month")}>
          {/* 狭い画面では、年月日の区切りで折り返す */}
          <span>
            "<span className={mark("year")}>{year}</span>/<wbr />
            <span className={mark("month")}>{month}</span>/<wbr />
            <span className="font-normal text-muted-foreground line-through">
              {day}
            </span>
            "
          </span>
          <span className="mt-1 font-sans text-xs font-normal leading-relaxed text-muted-foreground">
            {DAY_NOTE}
          </span>
        </Cell>
        <Cell style={at(1, LINE.shop)} active={is("shop")}>
          <span className="break-all">{JSON.stringify(cells[1])}</span>
        </Cell>
        <Cell style={at(1, LINE.yen)} active={is("yen")}>
          {JSON.stringify(cells[2])}
        </Cell>

        <p
          style={at(3, 1)}
          className="px-3 pt-2 font-mono text-xs font-bold text-foreground"
        >
          Row
        </p>
        <p
          style={at(3, 2)}
          className="mx-2 px-3 pt-2 font-mono text-xs font-bold text-foreground"
        >
          month: Month
        </p>
        {FIELDS.map((item) => (
          <button
            key={item.place}
            type="button"
            aria-pressed={is(item.place)}
            onClick={() => setField(item)}
            style={at(3, LINE[item.place])}
            className={`flex min-h-11 flex-wrap content-center items-baseline justify-between gap-x-3 rounded-lg border border-border bg-card px-3 py-2 text-left font-mono text-foreground transition duration-150 hover:bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-primary aria-pressed:border-primary aria-pressed:font-bold ${LINE[item.place] < LINE.shop ? "mx-4" : "mx-2"}`}
          >
            <span className="text-xs text-muted-foreground">
              {item.place}: {item.type}
            </span>
            <span className="min-w-0 break-all text-sm">
              {links[item.place].to}
            </span>
          </button>
        ))}
        {FIELDS.map(({ place }) => (
          <Arrow key={place} style={at(2, LINE[place])} active={is(place)} />
        ))}
      </div>

      <div
        role="status"
        className="min-h-28 rounded-lg border border-border bg-card p-3 text-sm text-foreground md:min-h-20"
      >
        <p className="break-words font-mono font-bold">
          {JSON.stringify(from)} → {field.place}: {field.type} ={" "}
          {/* 入らないときは、値を引用符ごと次の行へ送る */}
          <span className="inline-block max-w-full">{to}</span>
        </p>
        <p className="mt-1 leading-relaxed">{field.reason}</p>
      </div>
    </LabFrame>
  );
}

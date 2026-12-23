import { analyze, type Report } from "../core/meisai";

export type Field = "shop" | "date" | "yen";
export type Cells = Record<Field, string>;

/** read_rowが調べる順番。valueは、読めたときの集計から、その欄の値を取り出す */
export const FIELDS: {
  field: Field;
  label: string;
  value: (report: Report) => string;
}[] = [
  {
    field: "shop",
    label: "店名",
    value: ({ shops }) => JSON.stringify(shops[0].name),
  },
  {
    field: "date",
    label: "日付",
    value: ({ months }) => {
      const [year, month] = months[0].name.split("-").map(Number);
      return `Month { year: ${year}, month: ${month} }`;
    },
  },
  {
    field: "yen",
    label: "金額",
    value: ({ months }) => String(months[0].yen),
  },
];

export const EXAMPLES: { label: string; value: Cells }[] = [
  {
    label: "カンマ入りの金額",
    value: { date: "2026/06/08", shop: "スーパーみどり", yen: "4,280" },
  },
  { label: "合計の行", value: { date: "合計", shop: "", yen: "107,250" } },
  {
    label: "13月の日付",
    value: { date: "2026/13/03", shop: "動画見放題", yen: "1,290" },
  },
  {
    label: "返金",
    value: { date: "2026/09/25", shop: "家電のひかり", yen: "-18,400" },
  },
];

/** どの欄も読める行。1つの欄だけを調べるときに、ほかの欄へ入れる */
const READABLE: Cells = { date: "2026/01/01", shop: "店", yen: "1" };

/** 3つの欄を、CSVの1行にする。"は列を囲む記号なので、中からは取り除く */
export const lineOf = ({ date, shop, yen }: Cells) =>
  [date, shop, yen].map((cell) => `"${cell.replaceAll('"', "")}"`).join(",");

/** 1行だけの明細を、Rustで読んで集計する。読めずに飛ばされたらnull */
function read(cells: Cells): Report | null {
  // 動かすのは完成形なので、STEP 16で読めるようにする数字だけの日付も読む。このページのコードにそろえる
  if (/^\d+$/.test(cells.date.trim())) return null;
  const report = analyze(`日付,店名,金額\n${lineOf(cells)}`);
  return report.count === 1 ? report : null;
}

export interface RowCheck {
  /** FIELDSの順に並べた、Someの中身。Noneになる欄はnull */
  values: (string | null)[];
  /** 行を読めたか */
  ok: boolean;
}

/** 1行を、欄ごとと行全体の両方で、Rustに読ませる */
export function checkRow(cells: Cells): RowCheck {
  const values = FIELDS.map(({ field, value }) => {
    const report = read({ ...READABLE, [field]: cells[field] });
    return report && value(report);
  });
  return { values, ok: read(cells) !== null };
}

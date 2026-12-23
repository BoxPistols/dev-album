// 選んだファイルが画面に出るまでの段階と、段階ごとの値
import { encode } from "../core/encoding";
import {
  analyzeFiles,
  decodeCsv,
  type FileNote,
  type Report,
  type Row,
} from "../core/meisai";

export interface Stage {
  title: string;
  /** docs/main.jsにある書き方 */
  code: string;
}

/** 続けて動く段階を、受け持つ言語ごとにまとめたもの */
export const GROUPS: readonly {
  by: "JavaScript" | "Rust";
  stages: readonly Stage[];
}[] = [
  {
    by: "JavaScript",
    stages: [
      { title: "バイトを読む", code: "await file.arrayBuffer()" },
      { title: "文字にする", code: "decode(bytes)" },
    ],
  },
  {
    by: "Rust",
    stages: [
      { title: "明細を読む", code: "meisai.add(text)" },
      { title: "集計する", code: "meisai.report()" },
    ],
  },
  {
    by: "JavaScript",
    stages: [
      { title: "JSONを読む", code: "JSON.parse(meisai.report())" },
      { title: "画面に並べる", code: "span.textContent = text" },
    ],
  },
];

export const STAGES = GROUPS.flatMap(({ stages }) => stages);

const ROWS: readonly Row[] = ["2026-09", "2026-10", "2026-11"].map((month) => ({
  month,
  shop: "動画見放題",
  yen: 1290,
}));

const TEXT = [
  "日付,店名,金額",
  ...ROWS.map(
    ({ month, shop, yen }) => `${month.replace("-", "/")}/03,${shop},${yen}`,
  ),
].join("\n");

const TEXT_WITHOUT_YEN = "日付,店名\n2026/09/03,動画見放題";

/** 図で選べる明細 */
export interface Statement {
  label: string;
  bytes: Uint8Array<ArrayBuffer>;
  /** Rustのrowsに入る行 */
  rows: readonly Row[];
  /** 段階ごとに起きること。STAGESと同じ順 */
  notes: readonly string[];
}

const REPORT_NOTE =
  "rowsを集計し、結果を1つの文字列（JSON）で返します。明細をいくつ選んでも、すべて足したあとに1回だけ動きます。";
const PARSE_NOTE =
  "文字列を、JavaScriptのオブジェクトにします。report.countのように取り出せます。";
const SHOW_NOTE = "index.htmlで空けておいた場所に、1つずつ並べます。";

export const STATEMENTS: readonly Statement[] = [
  {
    label: "Shift_JISの明細",
    bytes: encode(TEXT, "Shift_JIS"),
    rows: ROWS,
    notes: [
      "ファイルの中身を、バイトの並びで受け取ります。「日付」の2文字は、Shift_JISでは93 FA 95 74の4バイトです。",
      "UTF-8として読めないバイトがあるので、Shift_JISとして読みます。",
      "1行ずつ、月・店名・金額の組にして、Rustの側のrowsに足します。",
      REPORT_NOTE,
      PARSE_NOTE,
      SHOW_NOTE,
    ],
  },
  {
    label: "UTF-8の明細",
    bytes: encode(TEXT, "UTF-8"),
    rows: ROWS,
    notes: [
      "ファイルの中身を、バイトの並びで受け取ります。「日付」の2文字は、UTF-8ではE6 97 A5 E4 BB 98の6バイトです。",
      "UTF-8として読めたので、そのまま使います。",
      "文字になったあとは、どの文字コードの明細でも同じです。",
      REPORT_NOTE,
      PARSE_NOTE,
      SHOW_NOTE,
    ],
  },
  {
    label: "金額の列が無い明細",
    bytes: encode(TEXT_WITHOUT_YEN, "UTF-8"),
    rows: [],
    notes: [
      "ファイルの中身を、バイトの並びで受け取ります。",
      "UTF-8として読めたので、そのまま使います。",
      "金額の列が無いので、Errを返します。main.jsのcatchが受け取り、理由を残します。",
      "rowsが空なので、件数は0です。ほかに読めた明細があれば、その分だけを集計します。",
      PARSE_NOTE,
      "件数が0なので、集計の欄は出さず、理由だけを並べます。",
    ],
  },
];

export interface Followed {
  text: string;
  note: FileNote;
  /** このページの時点のreportが返す値。値上げは、あとのページで足す */
  report: Omit<Report, "raises">;
}

/** 明細を1つ選んだときに、docs/main.jsと同じ順で動かした結果 */
export function follow({ bytes }: Statement): Followed {
  const text = decodeCsv(bytes.buffer);
  const { report, notes } = analyzeFiles([{ name: "明細.csv", text }]);
  const { raises: _, ...shown } = report;
  return { text, note: notes[0], report: shown };
}

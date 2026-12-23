// 選んだファイルが画面に出るまでの段階と、段階ごとの値
import {
  analyzeFiles,
  decodeCsv,
  type FileNote,
  type Report,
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

export interface Row {
  month: string;
  shop: string;
  yen: number;
}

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

/** 例の明細に出てくる字の、Shift_JISのバイト。TextEncoderはUTF-8にしか変えられない */
const SHIFT_JIS: Record<string, readonly [number, number]> = {
  日: [0x93, 0xfa],
  付: [0x95, 0x74],
  店: [0x93, 0x58],
  名: [0x96, 0xbc],
  金: [0x8b, 0xe0],
  額: [0x8a, 0x7a],
  動: [0x93, 0xae],
  画: [0x89, 0xe6],
  見: [0x8c, 0xa9],
  放: [0x95, 0xfa],
  題: [0x91, 0xe8],
};

const shiftJis = (text: string) =>
  Uint8Array.from([...text].flatMap((c) => SHIFT_JIS[c] ?? c.charCodeAt(0)));

const utf8 = (text: string) => new TextEncoder().encode(text);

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
    bytes: shiftJis(TEXT),
    rows: ROWS,
    notes: [
      "ファイルの中身を、バイトの並びで受け取ります。「日付」の2文字は、Shift_JISでは93 fa 95 74の4バイトです。",
      "UTF-8として読めないバイトがあるので、Shift_JISとして読みます。",
      "1行ずつ、月・店名・金額の組にして、Rustの側のrowsに足します。",
      REPORT_NOTE,
      PARSE_NOTE,
      SHOW_NOTE,
    ],
  },
  {
    label: "UTF-8の明細",
    bytes: utf8(TEXT),
    rows: ROWS,
    notes: [
      "ファイルの中身を、バイトの並びで受け取ります。「日付」の2文字は、UTF-8ではe6 97 a5 e4 bb 98の6バイトです。",
      "UTF-8として読めたので、そのまま使います。",
      "文字になったあとは、どの文字コードの明細でも同じです。",
      REPORT_NOTE,
      PARSE_NOTE,
      SHOW_NOTE,
    ],
  },
  {
    label: "金額の列が無い明細",
    bytes: utf8(TEXT_WITHOUT_YEN),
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

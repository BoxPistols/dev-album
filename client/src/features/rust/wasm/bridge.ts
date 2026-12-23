// 図（WasmBridge）に出すコードと、そのコードのとおりにRustを呼んだ結果。
import { Meisai } from "@tutorials/rust/meisai/docs/pkg/meisai.js";
import libSource from "@tutorials/rust/step-13-wasm/src/lib.rs?raw";
import type { Report } from "../core/meisai";
import { excerpt } from "../core/rust-source";

/** src/lib.rsに書いた関数の、名前・引数・戻り値の行 */
const signature = (name: string) =>
  excerpt(libSource, `pub fn ${name}(`, `pub fn ${name}(`).replace(/ \{$/, "");

/** JavaScriptから見たMeisaiと、Rustの関数 */
export const METHODS = [
  { ts: "new Meisai()", rust: signature("new") },
  { ts: "add(text: string): Uint32Array", rust: signature("add") },
  { ts: "report(): string", rust: signature("report") },
];
const [NEW, ADD, REPORT] = METHODS.map((method) => method.rust);

export interface Row {
  month: string;
  shop: string;
  yen: number;
}

/** 1行を動かしたときに、JavaScriptとRustの間を通ったもの */
export interface Crossing {
  /** 呼んだRustの関数。JavaScriptだけで済む行には無い */
  rust?: string;
  /** Rustへ渡した文字列 */
  sent?: string;
  /** JavaScriptに返った値 */
  returned?: string;
  /** RustがErrを返したときの、JavaScriptの例外の文 */
  thrown?: string;
  /** Rustの側に残っている明細 */
  rows: Row[];
  /** この行で使った、または新しくできたJavaScriptの変数 */
  value: { name: string; text: string };
}

/** 値上げの欄はSTEP 16で足すので、ここでは外す */
function reportOf(meisai: Meisai) {
  const { raises: _, ...report } = JSON.parse(meisai.report()) as Report;
  return report;
}

/** 明細の1行ずつを、Rustがどう読んだか */
function readRows(text: string): Row[] {
  const [header, ...lines] = text.split("\n");
  return lines.flatMap((line) => {
    const meisai = new Meisai();
    meisai.add(`${header}\n${line}`);
    const { months, shops } = reportOf(meisai);
    meisai.free();
    return months.map(({ name, yen }) => ({
      month: name,
      shop: shops[0].name,
      yen,
    }));
  });
}

/** 明細を足して集計するコードを、実物のwasmで1行ずつ動かす */
export function cross(texts: readonly string[]): Crossing[] {
  const meisai = new Meisai();
  let rows: Row[] = [];
  const before =
    texts.length > 1
      ? { name: "texts", text: JSON.stringify(texts) }
      : { name: "text", text: texts[0] };
  const result: Crossing[] = [
    { rust: NEW, returned: "Meisai", rows, value: before },
  ];
  try {
    for (const text of texts) {
      const call = { rust: ADD, sent: text, value: { name: "text", text } };
      try {
        const returned = JSON.stringify([...meisai.add(text)]);
        rows = [...rows, ...readRows(text)];
        result.push({ ...call, returned, rows });
      } catch (error) {
        const { message } = error as Error;
        const value = { name: "error.message", text: message };
        return [...result, { ...call, thrown: message, rows }, { rows, value }];
      }
    }
    const report = reportOf(meisai);
    const json = JSON.stringify(report);
    const first = JSON.stringify(report.recurring[0]);
    return [
      ...result,
      {
        rust: REPORT,
        returned: json,
        rows,
        value: { name: "json", text: json },
      },
      { rows, value: { name: "report.recurring[0]", text: first } },
    ];
  } finally {
    meisai.free();
  }
}

export interface Scene {
  label: string;
  source: string;
  /** 1か月ごとに分かれた明細 */
  texts: readonly string[];
  steps: readonly { line: number; note: string }[];
}

const HEADER = "日付,店名,金額";

export const SCENES: readonly Scene[] = [
  {
    label: "1か月ごとの明細を足す",
    source: `// textsは、9月・10月・11月の明細
const meisai = new Meisai();
for (const text of texts) {
  meisai.add(text);
}
const json = meisai.report();
const report = JSON.parse(json);`,
    texts: [
      `${HEADER}\n2026/09/03,動画見放題,1290`,
      `${HEADER}\n2026/10/03,動画見放題,1290`,
      `${HEADER}\n2026/11/03,動画見放題,1290\n合計,,1290`,
    ],
    steps: [
      {
        line: 2,
        note: "Rustの側に、空のrowsができます。JavaScriptのmeisaiは、その場所を指すだけの値です。明細の文字は、まだJavaScriptの側にあります。",
      },
      {
        line: 4,
        note: "文字列は、UTF-8のバイトに変えて、Rustの側へコピーします。読んだ行はrowsに入り、JavaScriptには、飛ばした行の番号だけが返ります。9月の明細には無いので、空です。",
      },
      {
        line: 4,
        note: "同じmeisaiに足すので、9月の行は残ったまま、2件になります。",
      },
      {
        line: 4,
        note: "11月の明細の3行目（合計）は、日付が無いので飛ばしました。その行番号が返ります。",
      },
      {
        line: 6,
        note: "3件を集計し、結果をJSONの文字列にして、JavaScriptへコピーします。rowsは、Rustの側に残ります。",
      },
      {
        line: 7,
        note: "文字列を、JavaScriptのオブジェクトにします。ここではRustを呼びません。",
      },
    ],
  },
  {
    label: "金額の列が無い明細を足す",
    source: `// textは、金額の列が無い明細
const meisai = new Meisai();
try {
  meisai.add(text);
} catch (error) {
  status.textContent = error.message;
}`,
    texts: ["日付,店名\n2026/09/03,動画見放題"],
    steps: [
      { line: 2, note: "Rustの側に、空のrowsができます。" },
      {
        line: 4,
        note: "金額の列が無いので、addはErrを返します。JavaScriptでは例外になり、catchに進みます。",
      },
      {
        line: 6,
        note: "error.messageには、STEP 8で書いた理由の文が入っています。",
      },
    ],
  },
];

export type Encoding = "UTF-8" | "Shift_JIS";

/** Shift_JISの2バイト文字と、そのバイト。最初に使うときに1回だけ作る */
let shiftJisTable: Map<string, number[]> | undefined;

/** 2バイトの組を全部並べ、Shift_JISとして読んだ文字から、逆に引ける表を作る */
function buildShiftJisTable(): Map<string, number[]> {
  const pairs: number[][] = [];
  for (let lead = 0x81; lead <= 0xfc; lead++) {
    // 0xA0～0xDFは1バイトの文字。0xED～0xF9は、保存には使われない
    if (lead > 0x9f && lead < 0xe0) continue;
    if (lead > 0xec && lead < 0xfa) continue;
    for (let trail = 0x40; trail <= 0xfc; trail++) pairs.push([lead, trail]);
  }
  const NEWLINE = 0x0a;
  const bytes = Uint8Array.from(pairs.flatMap((pair) => [...pair, NEWLINE]));
  const chars = new TextDecoder("shift_jis").decode(bytes).split("\n");

  const table = new Map<string, number[]>();
  chars.forEach((char, i) => {
    // 文字にならない組は、置き換え文字の�か、2文字以上になる
    if (char.length !== 1 || char === "\uFFFD") return;
    // 同じ文字が2か所にあるときは、先にあるほうを使う
    if (!table.has(char)) table.set(char, pairs[i]);
  });
  return table;
}

/** 見た目は同じで、番号が2つある文字。左の番号で入力されることがあり、Shift_JISから読むと右になる */
const SHIFT_JIS_TWINS: Record<string, string> = {
  "\u301C": "\uFF5E", // 〜
  "\u2212": "\uFF0D", // −
  "\u2014": "\u2015", // —
  "\u2016": "\u2225", // ‖
  "\u00A2": "\uFFE0", // ¢
  "\u00A3": "\uFFE1", // £
  "\u00AC": "\uFFE2", // ¬
};

/** 番号が2つある文字を、Shift_JISから読んだときの番号にそろえる */
export const toShiftJisChars = (text: string) =>
  [...text].map((char) => SHIFT_JIS_TWINS[char] ?? char).join("");

function shiftJisBytes(char: string): number[] | null {
  const code = char.codePointAt(0)!;
  if (code < 0x80) return [code];
  // 半角の¥は、\と同じバイトになる
  if (char === "¥") return [0x5c];
  // 半角のカタカナ
  if (code >= 0xff61 && code <= 0xff9f) return [code - 0xff61 + 0xa1];
  shiftJisTable ??= buildShiftJisTable();
  return shiftJisTable.get(char) ?? null;
}

/** バイトを、2桁の16進数で書く */
export const hex = (byte: number) =>
  byte.toString(16).toUpperCase().padStart(2, "0");

/** 1文字を保存したときのバイト。その文字コードに無い文字ならnull */
export function bytesOf(char: string, encoding: "UTF-8"): number[];
export function bytesOf(char: string, encoding: Encoding): number[] | null;
export function bytesOf(char: string, encoding: Encoding): number[] | null {
  return encoding === "UTF-8"
    ? [...new TextEncoder().encode(char)]
    : shiftJisBytes(char);
}

/** 文章を保存したファイルのバイト */
export function encode(
  text: string,
  encoding: Encoding,
): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(
    [...text].flatMap((char) => {
      const bytes = bytesOf(char, encoding);
      if (!bytes) throw new Error(`「${char}」は${encoding}に無い`);
      return bytes;
    }),
  );
}

/** src/main.rsのstr::from_utf8にあたる。UTF-8の並び方に合わなければnull */
export function readAsUtf8(bytes: Uint8Array): string | null {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      bytes,
    );
  } catch {
    return null;
  }
}

/** src/main.rsのSHIFT_JIS.decodeにあたる。合わないバイトは�に置き換えて進む */
export function readAsShiftJis(bytes: Uint8Array): string {
  return new TextDecoder("shift_jis").decode(bytes);
}

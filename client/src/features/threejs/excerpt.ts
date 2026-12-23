const MAX_COLUMNS = 96;

/** 全角を2文字分として数えた、行の幅 */
const columns = (line: string) => [...line].reduce((sum, char) => sum + (char.charCodeAt(0) > 0xff ? 2 : 1), 0);

// 本文の枠からはみ出す行は、行末のコメントを1つ上の行へ移す。横に送らないと解説が読めない状態を避けるため
function fitLine(line: string): string {
  const [, indent, code, comment] = /^(\s*)(\S.*?)\s+(\/\/ .*)$/.exec(line) ?? [];
  return comment !== undefined && columns(line) > MAX_COLUMNS ? `${indent}${comment}\n${indent}${code}` : line;
}

/**
 * 実際に動かすコードから、本文に載せる行だけを取り出す。
 * 本文用に書き写すと、デモを直したときに片方だけが古くなるため。
 *
 * `from`を含む最初の行から、それ以降で`to`を含む最初の行までを返す（`to`を省くと1行だけ）。
 * 行が見つからなければ例外にして、ページを描画するテストで気づけるようにする
 */
export function excerpt(code: string, from: string, to = from): string {
  const lines = code.split("\n");
  const start = lines.findIndex((line) => line.includes(from));
  const end = start < 0 ? -1 : lines.findIndex((line, index) => index >= start && line.includes(to));
  if (end < 0) throw new Error(`抜き出す行が見つかりません: 「${from}」から「${to}」まで`);
  const picked = lines.slice(start, end + 1);
  const indent = Math.min(...picked.filter((line) => line.trim() !== "").map((line) => line.search(/\S/)));
  return picked.map((line) => fitLine(line.slice(indent))).join("\n");
}

import { breaksLine, CLOSE, closeOf, OPEN, type Source } from "./parse";

/**
 * awaitの続きが、どのリクエストの、どの部品の中かを見失わないようにする。
 * `await x`を`$resume($save(),await $box(x))`に変え、続きが動き出す瞬間に、待ち始めたときの様子へ戻す。
 */

const PREFIX = /^([!~+-]|\+\+|--|typeof|void|delete|await|new)$/;

/** awaitが待つ式の、最後の語の番号 */
function operandEnd(source: Source, from: number): number {
  let i = from;
  while (PREFIX.test(source.text(i))) i++;
  if (source.text(i) === "async") i++;
  if (source.text(i) === "function") {
    while (source.text(i) !== "(") i++;
    i = closeOf(source, i) + 1;
  }
  let last = OPEN.test(source.text(i)) || source.text(i) === "`" ? closeOf(source, i) : i;
  for (;;) {
    const next = source.text(last + 1);
    if (next === "." || next === "?.") {
      const member = source.text(last + 2);
      if (next === "?." && OPEN.test(member)) last = closeOf(source, last + 2);
      else last += member === "#" ? 3 : 2;
    } else if (next === "(" || next === "[" || next === "`") last = closeOf(source, last + 1);
    // 改行のあとの++は、次の文のはじまり
    else return /^(\+\+|--)$/.test(next) && !breaksLine(source, last + 1) ? last + 1 : last;
  }
}

interface AwaitPlace {
  /** 語の番号 */
  index: number;
  start: number;
  operand: number;
  end: number;
}

export function findAwaits(source: Source): AwaitPlace[] {
  const { tokens } = source;
  return tokens.flatMap((token, i) => {
    if (source.text(i) !== "await") return [];
    // user.awaitや、{ await: 1 }、for await (…)は、待つ式ではない
    if (/^(\.|\?\.|for)$/.test(source.text(i - 1)) || /^[:,)}=]?$/.test(source.text(i + 1))) return [];
    return [{ index: i, start: token.start, operand: token.end, end: tokens[operandEnd(source, i + 1)].end }];
  });
}

/** 閉じるかっこに対応する、開く語の番号 */
function openOf(source: Source, from: number): number {
  let depth = 0;
  for (let i = from; i > 0; i--) {
    if (CLOSE.test(source.text(i))) depth++;
    else if (OPEN.test(source.text(i)) && --depth === 0) return i;
  }
  return 0;
}

/** 引数の書き始めの語から前へ見て、その関数にasyncが付いているかを調べる */
function hasAsync(source: Source, head: number): boolean {
  const { text } = source;
  // `async a => …`の範囲は、asyncから始まる
  if (text(head) === "async") return true;
  const last = text(head) === "(" ? closeOf(source, head) : head;
  if (text(last + 1) === "=>") return text(head - 1) === "async";
  // 関数とメソッドの書き始めは、async・function・*・名前の順に並ぶ
  let i = head - 1;
  if (text(i) === "]") i = openOf(source, i) - 1;
  else if (!/^(function|\*)$/.test(text(i))) i -= text(i - 1) === "#" ? 2 : 1;
  if (text(i) === "*") i--;
  if (text(i) === "function") i--;
  return text(i) === "async";
}

/** asyncの無い関数の中に書いたawaitの行。直す所は関数ごとに1つなので、はじめの1つだけを返す */
export function awaitsOutsideAsync(source: Source): number[] {
  const { tokens, text } = source;
  const lines = new Map<number, number>();
  // for await (…)も、asyncの付いた関数の中だけで使える
  const loops = tokens.flatMap((_, i) => (text(i - 1) === "for" && text(i) === "await" ? [i] : []));
  const places = [...findAwaits(source).map(({ index }) => index), ...loops].sort((a, b) => a - b);
  for (const index of places) {
    const heads = source.scopes
      // 0から始まるのは、ファイル全体の範囲
      .filter((s) => s.isFunctionScope && s.startTokenIndex > 0 && s.startTokenIndex <= index && index < s.endTokenIndex)
      .map((s) => s.startTokenIndex)
      .sort((a, b) => b - a);
    // {から始まるのは本文だけの範囲。引数から始まる範囲を、内側から探す
    const head = heads.find((i) => text(i) !== "{");
    if (head !== undefined && !lines.has(head) && !hasAsync(source, head)) lines.set(head, source.lineAt(tokens[index].start));
  }
  return [...lines.values()];
}

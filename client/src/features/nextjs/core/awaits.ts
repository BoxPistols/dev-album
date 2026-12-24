import type { Source } from "./parse";

/**
 * awaitの続きが、どのリクエストの、どの部品の中かを見失わないようにする。
 * `await x`を`$resume($save(),await $box(x))`に変え、続きが動き出す瞬間に、待ち始めたときの様子へ戻す。
 */

const PREFIX = /^([!~+-]|\+\+|--|typeof|void|delete|await|new)$/;
const OPEN = /^([({[]|\$\{)$/;
const CLOSE = /^[)}\]]$/;

/** 開くかっこ（またはテンプレートの始まり）に対応する、閉じる語の番号 */
function closeOf(source: Source, from: number): number {
  const inTemplate = source.text(from) === "`";
  let depth = 0;
  for (let i = from + (inTemplate ? 1 : 0); i < source.tokens.length; i++) {
    const text = source.text(i);
    if (inTemplate && depth === 0 && text === "`") return i;
    if (OPEN.test(text)) depth++;
    else if (CLOSE.test(text) && --depth === 0 && !inTemplate) return i;
  }
  return source.tokens.length - 1;
}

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
    else return last;
  }
}

export function findAwaits(source: Source): { start: number; operand: number; end: number }[] {
  const { tokens } = source;
  return tokens.flatMap((token, i) => {
    if (source.text(i) !== "await") return [];
    // user.awaitや、{ await: 1 }、for await (…)は、待つ式ではない
    if (/^(\.|\?\.|for)$/.test(source.text(i - 1)) || /^[:,)}=]?$/.test(source.text(i + 1))) return [];
    return [{ start: token.start, operand: token.end, end: tokens[operandEnd(source, i + 1)].end }];
  });
}

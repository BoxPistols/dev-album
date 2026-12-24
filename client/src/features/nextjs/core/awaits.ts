import { breaksLine, closeOf, OPEN, type Source } from "./parse";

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

export function findAwaits(source: Source): { start: number; operand: number; end: number }[] {
  const { tokens } = source;
  return tokens.flatMap((token, i) => {
    if (source.text(i) !== "await") return [];
    // user.awaitや、{ await: 1 }、for await (…)は、待つ式ではない
    if (/^(\.|\?\.|for)$/.test(source.text(i - 1)) || /^[:,)}=]?$/.test(source.text(i + 1))) return [];
    return [{ start: token.start, operand: token.end, end: tokens[operandEnd(source, i + 1)].end }];
  });
}

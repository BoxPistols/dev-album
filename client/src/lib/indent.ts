export interface Selected {
  code: string;
  start: number;
  end: number;
}

const STEP = "  ";

/**
 * Tabを押したときの字下げ。Shift+Tabでは、行頭の空白を2つ減らす。変わらないときはnull。
 * 範囲を選んでいるときは、選んだ文字を消さずに、かかっている行をすべて動かす
 */
export function indent(
  { code, start, end }: Selected,
  outdent: boolean,
): Selected | null {
  if (!outdent && start === end)
    return {
      code: code.slice(0, start) + STEP + code.slice(end),
      start: start + STEP.length,
      end: start + STEP.length,
    };

  const from = code.lastIndexOf("\n", start - 1) + 1;
  // 行の先頭までを選んだときは、その行を含めない
  const last = end > start && code[end - 1] === "\n" ? end - 1 : end;
  const next = code.indexOf("\n", last);
  const to = next < 0 ? code.length : next;

  let [at, movedStart, movedEnd] = [from, start, end];
  const rows = code
    .slice(from, to)
    .split("\n")
    .map((row) => {
      const cut = outdent && row.startsWith(STEP);
      const add = !outdent && row !== "";
      const shift = add ? STEP.length : cut ? -STEP.length : 0;
      // 行の先頭より後ろにある端だけを、動いた分だけずらす。削った空白の中にあった端は、行の先頭に置く
      if (shift > 0 ? start > at : start >= at)
        movedStart += Math.max(shift, at - start);
      if (end >= at) movedEnd += Math.max(shift, at - end);
      at += row.length + 1;
      return add ? STEP + row : cut ? row.slice(STEP.length) : row;
    });
  const moved = code.slice(0, from) + rows.join("\n") + code.slice(to);
  return moved === code
    ? null
    : { code: moved, start: movedStart, end: movedEnd };
}

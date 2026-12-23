/** matchのどの行に当てはまったか。endは、最後の文字のあとの処理 */
export type Arm = "quote" | "comma" | "other" | "end";

/** split_lineの、matchの行と、そのあとの1行 */
export const ARMS: { arm: Arm; code: string; text: string }[] = [
  {
    arm: "quote",
    code: `'"' => quoted = !quoted,`,
    text: "囲みの中と外を切り替える",
  },
  {
    arm: "comma",
    code: "',' if !quoted => cells.push(…),",
    text: "囲みの外のカンマ。ここまでを1列にする",
  },
  { arm: "other", code: "_ => cell.push(c),", text: "cellの後ろに足す" },
  {
    arm: "end",
    code: "cells.push(cell);",
    text: "行の終わり。残りを最後の列にする",
  },
];

export interface SplitState {
  arm: Arm;
  quoted: boolean;
  cell: string;
  cells: string[];
}

/** src/csv.rsのsplit_lineと同じ順に進め、1文字ごとの変数の中身を返す */
export function traceSplit(line: string): SplitState[] {
  const states: SplitState[] = [];
  let quoted = false;
  let cell = "";
  let cells: string[] = [];
  const record = (arm: Arm) => states.push({ arm, quoted, cell, cells });
  for (const c of line) {
    if (c === '"') {
      quoted = !quoted;
      record("quote");
    } else if (c === "," && !quoted) {
      cells = [...cells, cell];
      cell = "";
      record("comma");
    } else {
      cell += c;
      record("other");
    }
  }
  cells = [...cells, cell];
  cell = "";
  record("end");
  return states;
}

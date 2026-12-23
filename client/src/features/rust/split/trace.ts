/** matchのどの行に当てはまったか。endは、最後の文字のあとの処理 */
export type Arm = "quote" | "comma" | "other" | "end";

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

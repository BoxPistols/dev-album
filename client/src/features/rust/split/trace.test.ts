import { describe, expect, it } from "vitest";
import csvSource from "@tutorials/rust/step-05-split/src/csv.rs?raw";
import { SNIPPETS } from "./data";
import { SPLIT_CASES } from "./snippets";
import { traceSplit } from "./trace";

describe("列に分ける図", () => {
  it("実物のsplit_lineと同じ列に分ける", () => {
    // 記録を取ったコードが、アプリのコードと同じものか
    expect(SNIPPETS.cases.source).toContain(csvSource.trim());
    const rust = SNIPPETS.cases.result.output
      .split("\n")
      .map((line) => JSON.parse(line) as string[]);
    expect(SPLIT_CASES.map((line) => traceSplit(line).at(-1)?.cells)).toEqual(
      rust,
    );
  });

  it("1文字ごとの状態と、行の終わりの状態を返す", () => {
    const line = '本,"a,b"';
    const states = traceSplit(line);
    expect(states).toHaveLength([...line].length + 1);
    expect(states.map((s) => s.arm)).toEqual([
      "other",
      "comma",
      "quote",
      "other",
      "other",
      "other",
      "quote",
      "end",
    ]);
  });
});

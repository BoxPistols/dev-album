import { describe, expect, it } from "vitest";
import { PLACEMENTS } from "./data";
import { overlapOf, spanOf } from "./timeline";

describe("借用が続く範囲の図", () => {
  it.each(PLACEMENTS)(
    "$label: 帯が重なるときだけ、rustcが止める",
    ({ snippet: { source, result } }) => {
      const overlap = overlapOf(
        spanOf(source, "first"),
        spanOf(source, "push"),
      );
      expect(result.kind).toBe(overlap ? "compile" : "ok");
    },
  );

  it("帯の始まり・重なった行・帯の終わりが、rustcの指す行と同じ", () => {
    const [{ source, result }] = PLACEMENTS.map((p) => p.snippet).filter(
      (snippet) => snippet.result.kind === "compile",
    );
    // `3 |     let first = &rows[0];`のように、行番号で始まる行を拾う
    const pointed = [...result.output.matchAll(/^(\d+) \|/gm)].map(([, n]) =>
      Number(n),
    );
    const first = spanOf(source, "first");
    const push = spanOf(source, "push");
    expect(pointed).toEqual([first.from, push.from, first.to]);
  });

  it("名前の一部が同じ語は数えない", () => {
    expect(spanOf("a\nfirst\nfirst_day\npush", "first")).toEqual({
      from: 2,
      to: 2,
    });
  });
});

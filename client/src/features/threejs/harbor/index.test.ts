import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { pages } from "@/lib/navigation";
import { harborDemo, type HarborDemoName } from "./index";

const DEMOS: HarborDemoName[] = [
  "overview", "smallGrid", "grid", "contour", "light", "shadow", "glsl", "waves", "modelWater", "deep", "school", "snow", "picking", "workflow",
];
const titles = new Set(pages.filter(({ sectionId }) => sectionId === "ocean" || sectionId === "dataviz").map(({ title }) => title));

describe.each(DEMOS)("harborDemo（%s）", (name) => {
  const parts = harborDemo(name);
  const code = parts.map((part) => part.code).join("\n");

  it("つなぐと1本のJavaScriptとして読める", () => {
    // 部品の間で同じ名前を2回宣言していると、ここで構文エラーになる
    expect(() => new vm.Script(code)).not.toThrow();
  });

  it("プレビューのHTMLを途中で閉じる文字列を含まない", () => {
    expect(code).not.toMatch(/<\/script/i);
  });

  it("別のページで説明する部品は、海の編かデータ可視化編にある題名を指す", () => {
    for (const { name: part, shownIn } of parts) {
      if (shownIn !== undefined) expect(titles, part).toContain(shownIn);
    }
  });

  it("最後に、組み立てのコードを持つ", () => {
    expect(parts.at(-1)?.name).toBe("組み立て");
    expect(parts.at(-1)?.shownIn).toBeUndefined();
  });
});

it("どの部品も、海の編かデータ可視化編のページで説明される", () => {
  const all = DEMOS.flatMap((name) => harborDemo(name));
  const explainedHere = new Set(all.filter(({ shownIn }) => shownIn === undefined).map(({ name }) => name));
  const datavizTitles = new Set(pages.filter(({ sectionId }) => sectionId === "dataviz").map(({ title }) => title));
  for (const { name, shownIn } of all) {
    if (shownIn !== undefined && datavizTitles.has(shownIn)) expect(explainedHere, shownIn).toContain(name);
  }
});

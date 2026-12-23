import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { pages } from "@/lib/navigation";
import { linkThreeImports } from "@/lib/preview";
import { BASICS_DEMO_NAMES, SAMPLES, basicsDemo } from "./index";

const titles = new Set(pages.filter(({ sectionId }) => sectionId === "basics" || sectionId === "applied").map(({ title }) => title));

describe.each(BASICS_DEMO_NAMES)("basicsDemo（%s）", (name) => {
  const parts = basicsDemo(name);
  const code = parts.map((part) => part.code).join("\n");

  it("つなぐと1本のJavaScriptとして読める", () => {
    // 部品の間で同じ名前を2回宣言していると、ここで構文エラーになる
    expect(() => new vm.Script(linkThreeImports(code))).not.toThrow();
  });

  it("プレビューのHTMLを途中で閉じる文字列を含まない", () => {
    expect(code).not.toMatch(/<\/script/i);
  });

  it("別のページで説明する部品は、基礎編か応用編にある題名を指す", () => {
    for (const { name: part, shownIn } of parts) {
      if (shownIn !== undefined) expect(titles, part).toContain(shownIn);
    }
  });

  it("最後に、組み立てのコードを持つ", () => {
    expect(parts.at(-1)?.name).toBe("組み立て");
    expect(parts.at(-1)?.shownIn).toBeUndefined();
  });
});

describe.each(Object.entries(SAMPLES))("SAMPLES（%s）", (_, code) => {
  it("1本のJavaScriptとして読める", () => {
    expect(() => new vm.Script(linkThreeImports(code))).not.toThrow();
  });

  it("コード欄に収まる長さの行だけを持つ", () => {
    for (const line of code.split("\n")) {
      const width = [...line].reduce((sum, char) => sum + (char.charCodeAt(0) > 0xff ? 2 : 1), 0);
      expect(width, line).toBeLessThanOrEqual(100);
    }
  });
});

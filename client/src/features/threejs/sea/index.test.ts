import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { pages } from "@/lib/navigation";
import { seaDemo, type SeaPage } from "./index";

const PAGES: SeaPage[] = ["sky", "fft", "surface", "hdr", "voyage"];
const titles = new Set(pages.filter(({ sectionId }) => sectionId === "ocean").map(({ title }) => title));

describe.each(PAGES)("seaDemo（%s）", (page) => {
  const parts = seaDemo(page);

  it("つなぐと1本のJavaScriptとして読める", () => {
    // 部品の間で同じ名前を2回宣言していると、ここで構文エラーになる
    expect(() => new vm.Script(parts.map(({ code }) => code).join("\n"))).not.toThrow();
  });

  it("プレビューのHTMLを途中で閉じる文字列を含まない", () => {
    expect(parts.map(({ code }) => code).join("\n")).not.toMatch(/<\/script/i);
  });

  it("別のページで説明する部品は、海の編にある題名を指す", () => {
    for (const { name, shownIn } of parts) {
      if (shownIn !== undefined) expect(titles, name).toContain(shownIn);
    }
  });

  it("このページで説明する部品と、組み立てのコードを持つ", () => {
    const own = parts.filter(({ shownIn }) => shownIn === undefined).map(({ name }) => name);
    expect(own.length).toBeGreaterThanOrEqual(2);
    expect(own.at(-1)).toBe("組み立て");
  });
});

it("どの部品も、いずれかのページで説明される", () => {
  const all = new Set(PAGES.flatMap((page) => seaDemo(page).map(({ name }) => name)));
  const explained = new Set(PAGES.flatMap((page) => seaDemo(page).filter(({ shownIn }) => shownIn === undefined).map(({ name }) => name)));
  expect(explained).toEqual(all);
});

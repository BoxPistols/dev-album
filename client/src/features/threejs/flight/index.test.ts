import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { pages } from "@/lib/navigation";
import { flightDemo, type FlightPage } from "./index";

const PAGES: FlightPage[] = ["overview", "aircraft", "terrain", "physics", "camera", "hud-gameloop"];
const titles = new Set(pages.filter(({ path }) => path.startsWith("/threejs/ocean/") || path.startsWith("/threejs/game-dev/")).map(({ title }) => title));

describe.each(PAGES)("flightDemo（%s）", (page) => {
  const parts = flightDemo(page);
  const code = parts.map((part) => part.code).join("\n");

  it("つなぐと1本のJavaScriptとして読める", () => {
    // 部品の間で同じ名前を2回宣言していると、ここで構文エラーになる
    expect(() => new vm.Script(code)).not.toThrow();
  });

  it("プレビューのHTMLを途中で閉じる文字列を含まない", () => {
    expect(code).not.toMatch(/<\/script/i);
  });

  it("別のページで説明する部品は、海の編か開発編にある題名を指す", () => {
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

it("どの部品も、海の編か開発編のページで説明される", () => {
  const own = new Set(PAGES.flatMap((page) => flightDemo(page).filter(({ shownIn }) => shownIn === undefined).map(({ name }) => name)));
  const borrowed = PAGES.flatMap((page) => flightDemo(page)).filter(({ shownIn }) => shownIn !== undefined);
  const flightTitles = new Set(pages.filter(({ path }) => path.startsWith("/threejs/game-dev/")).map(({ title }) => title));
  for (const { name, shownIn } of borrowed) {
    if (shownIn !== undefined && flightTitles.has(shownIn)) expect(own, shownIn).toContain(name);
  }
});

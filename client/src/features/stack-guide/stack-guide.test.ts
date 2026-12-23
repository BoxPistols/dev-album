import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PAGE_SOURCES } from "@/data/page-sources";
import { getPageByPath } from "@/lib/navigation";
import { STACK_GUIDES, type StackGuide, type StackGuideId } from "./guides";
import { japanOf, spread, TRENDS, usageOf } from "./trends";

const guides = Object.entries(STACK_GUIDES) as [StackGuideId, StackGuide][];
const PAGES = join(import.meta.dirname, "../../pages");

/** 本文に書いた数字の元。「年: 値」で、trends.jsonの値と突き合わせる */
const CLAIMS: [StackGuideId, string, number | null][] = [
  ["go", "2017年の4.2%", TRENDS.languages.usage.Go[0]],
  ["go", "2026年の16.5%", TRENDS.languages.usage.Go.at(-1)!],
  ["rust", "2019年の3.2%", TRENDS.languages.usage.Rust[2]],
  ["rust", "2026年の18.0%", TRENDS.languages.usage.Rust.at(-1)!],
  ["ai-ml", "2017年の31.7%", TRENDS.languages.usage.Python[0]],
  ["ai-ml", "2026年の58.0%", TRENDS.languages.usage.Python.at(-1)!],
  ["ai-ml", "2024年の9.9%", TRENDS.frameworks.usage.FastAPI.at(-3)!],
  ["ai-ml", "2026年の18.5%", TRENDS.frameworks.usage.FastAPI.at(-1)!],
  ["react", "2026年は41.5%", TRENDS.frameworks.usage.React.at(-1)!],
  ["laravel-rust", "7.6%", TRENDS.frameworks.usage.Laravel.at(-1)!],
];

describe("技術の使い分け", () => {
  it.each(guides)("%s: 講座の1ページ目に載せ、出典を付ける", (id, guide) => {
    expect(getPageByPath(`/${id}`)?.step).toBe(1);
    const home = readFileSync(join(PAGES, id, "Home.tsx"), "utf8");
    expect(home).toContain(`<StackGuide id="${id}" />`);
    // 出典欄は前後ナビが描く。前後ナビの無いページは、自分で置く
    expect(home).toMatch(
      new RegExp(`<PageNavigation />|<PageSources path="/${id}" />`),
    );
    expect(
      PAGE_SOURCES.curated.some((entry) => entry.pages.includes(`/${id}`)),
    ).toBe(true);
    for (const { href, linked, pick } of guide.others) {
      if (linked) expect(pick.split(linked)).toHaveLength(2);
      if (href) expect(getPageByPath(href), href).toBeDefined();
      expect(href, "自分の講座へは誘導しない").not.toBe(`/${id}`);
    }
  });

  it.each(CLAIMS)("%s: 「%s」が調査の値と合う", (id, text, value) => {
    expect(JSON.stringify(STACK_GUIDES[id])).toContain(text);
    expect(text).toContain(`${value?.toFixed(1)}%`);
  });

  it.each(guides.filter(([, guide]) => guide.japan))(
    "%s: 本文に書いた倍率が、色を付けた言語の値と合う",
    (_, { japan, reading }) => {
      const written = /3年で([\d.]+)倍/.exec(reading)?.[1];
      if (written) expect(written).toBe(japanOf(japan!)[0].times.toFixed(1));
      expect(TRENDS.japan.to - TRENDS.japan.from).toBe(3);
    },
  );

  it("並びや差を書いた文が、調査の値と合う", () => {
    const {
      React,
      "Vue.js": Vue,
      Angular,
      Svelte,
      jQuery,
    } = TRENDS.frameworks.usage;
    const last = (values: readonly (number | null)[]) => values.at(-1)!;
    // 「画面を作る技術の中では、Reactを使う人がいちばん多く」「2021年からは4割前後」
    for (const other of [Vue, Angular, Svelte, jQuery])
      expect(last(React)).toBeGreaterThan(last(other));
    for (const value of React.slice(1))
      expect(Math.abs(value - 42)).toBeLessThanOrEqual(3);
    // 「Vueの2倍以上の人」「2020年から15〜19%の間」
    expect(last(React) / last(Vue)).toBeGreaterThan(2);
    expect(Math.min(...Vue)).toBeGreaterThanOrEqual(15);
    expect(Math.max(...Vue)).toBeLessThanOrEqual(19);
    // 「Goを少し上回りました」「2026年は、どちらも18%前後」
    const { Rust, Go, PHP } = TRENDS.languages.usage;
    expect(last(Rust) - last(Go)).toBeGreaterThan(0);
    for (const value of [last(Rust), last(PHP)])
      expect(Math.round(value)).toBe(18);
  });

  it("2022年のPHPは、当時の結果に直した値を使う", () => {
    const { years, usage } = TRENDS.languages;
    expect(usage.PHP[years.indexOf(2022)]).toBe(20.9);
  });

  it("年の数と、技術ごとの値の数がそろう", () => {
    for (const [, { usage }] of guides) {
      if (!usage) continue;
      const { years, series } = usageOf(usage);
      expect(years.at(-1)).toBe(TRENDS.surveyYear);
      for (const { values } of series)
        expect(values).toHaveLength(years.length);
    }
  });
});

describe("spread（右端の名前の位置）", () => {
  it("離れていれば動かさない", () => {
    expect(spread([10, 50, 90], 18, 200)).toEqual([10, 50, 90]);
  });

  it("重なるものを、順番を変えずに離す", () => {
    expect(spread([50, 48, 55], 18, 200)).toEqual([66, 48, 84]);
  });

  it("下にはみ出さない", () => {
    const placed = spread([190, 195, 198], 18, 200);
    expect(Math.max(...placed)).toBe(200);
    expect(placed).toEqual([164, 182, 200]);
  });
});

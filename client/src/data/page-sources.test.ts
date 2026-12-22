import { describe, expect, it } from "vitest";
import { renderPageSourcesModule } from "../../../vite-page-sources-plugin";
import { pages } from "../lib/navigation";
import { PAGE_SOURCES, type PageSourceEntry } from "./page-sources";
import { getGeneratedSourcesForPage, getSourcesForPage } from "./sources";

function idsFor(entries: readonly PageSourceEntry[], path: string): string[] {
  return entries.filter((e) => e.pages.includes(path)).map((e) => e.source.id);
}

describe("出典欄のデータ", () => {
  it("どのページでも、正本と同じ出典が同じ順で出る", () => {
    let total = 0;
    for (const { path } of pages) {
      const curated = getSourcesForPage(path).map((s) => s.id);
      const generated = getGeneratedSourcesForPage(path).map((s) => s.id);
      expect(idsFor(PAGE_SOURCES.curated, path), path).toEqual(curated);
      expect(idsFor(PAGE_SOURCES.generated, path), path).toEqual(generated);
      total += curated.length + generated.length;
    }
    expect(total).toBeGreaterThan(0);
  });

  it("照合用の引用を含まない", () => {
    for (const { source } of [
      ...PAGE_SOURCES.curated,
      ...PAGE_SOURCES.generated,
    ]) {
      expect(source).not.toHaveProperty("quotes");
    }
  });

  it("ビルドで置き換えるモジュールは、同じ値を持つ", () => {
    const json = renderPageSourcesModule()
      .replace(/^export const PAGE_SOURCES = /, "")
      .replace(/;$/, "");
    expect(JSON.parse(json)).toEqual(JSON.parse(JSON.stringify(PAGE_SOURCES)));
  });
});

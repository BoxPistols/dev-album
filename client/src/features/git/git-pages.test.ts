import { describe, expect, it } from "vitest";
import { getManualPages } from "@/lib/navigation";
import app from "@/App.tsx?raw";
import { SCENARIOS } from "./scenarios";

const sources = import.meta.glob<string>("../../pages/git/**/*.tsx", {
  eager: true,
  query: "?raw",
  import: "default",
});

/** ページのパスから、そのソースを引く */
function sourceOf(path: string): string {
  const name = app.match(
    new RegExp(`path=\\{?"${path}"\\}? component=\\{(\\w+)\\}`),
  )?.[1];
  const file = app.match(
    new RegExp(
      `${name}\\b[^\\n]*import\\(["'][^"']*?(pages/git/[^"']+)["']\\)`,
    ),
  )?.[1];
  return sources[`../../${file}.tsx`];
}

describe("Gitマニュアルのページ", () => {
  const pages = getManualPages("git");

  it("STEPの番号と総数を、手で書いていない", () => {
    const written = Object.entries(sources)
      .filter(([, source]) => /STEP \d+ ?\/ ?\d+/.test(source))
      .map(([path]) => path);
    expect(written).toEqual([]);
  });

  it.each(pages.slice(0, -1).map((page, i) => [page.path, pages[i + 1].path]))(
    "「%s」から、次の「%s」へ進める",
    (path, next) => {
      const source = sourceOf(path);
      expect(source).toBeTruthy();
      // PageNavigationは、navigation.tsから次のページを出す
      expect(source.includes("<PageNavigation") || source.includes(next)).toBe(
        true,
      );
    },
  );

  it("どの練習も、どこかのページに置いてある", () => {
    const all = Object.values(sources).join("\n");
    for (const id of Object.keys(SCENARIOS))
      expect(all).toContain(`<GitTerminal id="${id}"`);
  });
});

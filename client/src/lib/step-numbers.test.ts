import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getManualPages, manuals } from "./navigation";

const PAGES_DIR = join(import.meta.dirname, "../pages");

const tsxFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return tsxFiles(path);
    return entry.name.endsWith(".tsx") ? [path] : [];
  });

describe("STEPの番号", () => {
  it("見出しの上の番号は手で書かず、StepBadgeで出す", () => {
    const handWritten = tsxFiles(PAGES_DIR).filter(path =>
      /<(span|div) className="[^"]*(step-badge|rounded-full)[^"]*">\s*STEP \d+/.test(readFileSync(path, "utf8"))
    );
    expect(handWritten).toEqual([]);
  });

  it("Homeの一覧に書いた番号の範囲は、章をまたがず、すき間なく最後のページまで続く", () => {
    for (const { id } of manuals) {
      const home = join(PAGES_DIR, id, "Home.tsx");
      if (!existsSync(home)) continue;
      const ranges = [...readFileSync(home, "utf8").matchAll(/steps: ["']STEP (\d+)(?:-(\d+))?["']/g)].map(match => ({
        first: Number(match[1]),
        last: Number(match[2] ?? match[1]),
      }));
      if (ranges.length === 0) continue;
      const pages = getManualPages(id);
      const sectionOf = (step: number) => pages.find(page => page.step === step)?.sectionId;

      for (const [index, { first, last }] of ranges.entries()) {
        expect(sectionOf(first), `${id}のSTEP ${first}-${last}`).toBe(sectionOf(last));
        if (index > 0) expect(first, `${id}のSTEP ${first}-${last}`).toBe(ranges[index - 1].last + 1);
      }
      expect(ranges.at(-1)?.last, `${id}の一覧の終わり`).toBe(pages.at(-1)?.step);
    }
  });
});

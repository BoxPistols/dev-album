// 写実的な3D描画のSkill（.claude/skills/photoreal-scene）が、部品と出典からずれていないかを見張る
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { THREEJS_SOURCES } from "@/data/sources-threejs";

const SKILL = resolve(__dirname, "../../../../.claude/skills/photoreal-scene");
const read = (path: string) => readFileSync(resolve(SKILL, path), "utf8");
const docs = ["SKILL.md", ...readdirSync(resolve(SKILL, "references")).map((name) => `references/${name}`)];

describe("Skillの出典の一覧", () => {
  const urls = read("references/sources.md").match(/https?:\/\/[^\s|)]+/g) ?? [];

  it("載せたURLは、引用を照合できる形で登録してある", () => {
    const known = new Set(THREEJS_SOURCES.map(({ url }) => url));
    expect(urls.length).toBeGreaterThan(20);
    expect(urls.filter((url) => !known.has(url))).toEqual([]);
  });

  it("同じ行に、使う部品と利用の条件が書いてある", () => {
    const rows = read("references/sources.md")
      .split("\n")
      .filter((line) => line.startsWith("|") && line.includes("https://"));
    expect(rows).toHaveLength(urls.length);
    for (const row of rows) expect(row.split("|").map((cell) => cell.trim()).slice(1, -1).every(Boolean), row).toBe(true);
  });
});

describe("Skillの説明とコマンド", () => {
  // 波かっこでまとめて書いたファイル名（sea/{stage,sky}.js）を、1つずつに戻す
  const folders: Record<string, string> = { "$P": "sea", "$PARTS/sea": "sea", sea: "sea", "$L": "lighthouse", "$H": "harbor" };
  const groups = docs.flatMap((doc) =>
    [...read(doc).matchAll(/([$\w/]+)\/\{([\w,]+)\}\.js/g)].map(([text, folder, names]) => ({ doc, text, folder, names: names.split(",") })),
  );

  it("まとめて書いた部品が、すべてある", () => {
    expect(groups.length).toBeGreaterThan(5);
    const missing = groups
      .filter(({ folder }) => folder in folders)
      .flatMap(({ doc, folder, names }) =>
        names.filter((name) => !existsSync(resolve(__dirname, folders[folder], `${name}.js`))).map((name) => `${doc}: ${folder}/${name}.js`),
      );
    expect(missing).toEqual([]);
  });

  it("日差しの部品を使う例には、物を作る道具も入っている", () => {
    const without = groups.filter(({ folder, names }) => folders[folder] === "sea" && names.includes("model") && !names.includes("tools"));
    expect(without.map(({ doc, text }) => `${doc}: ${text}`)).toEqual([]);
  });

  it("手引きに書いた関数が、starters/の部品にある", () => {
    const code = readdirSync(resolve(SKILL, "starters")).map((name) => read(`starters/${name}`)).join("\n");
    const methods = ["set", "update"];   // 返り値が持つ関数
    const names = [...read("references/apply.md").matchAll(/`(\w+)\(/g)].map(([, name]) => name).filter((name) => !methods.includes(name));
    expect(names.length).toBeGreaterThan(8);
    expect(names.filter((name) => !code.includes(`function ${name}(`))).toEqual([]);
  });

  it("商品の撮影台が置き換える文面が、土台のシェーダーに1か所だけある", () => {
    const stage = readFileSync(resolve(__dirname, "sea/stage.js"), "utf8");
    const targets = [...read("starters/product.js").matchAll(/swap\('([^']+)'/g)].map(([, text]) => text);
    expect(targets).toHaveLength(2);
    for (const text of targets) expect(stage.split(text), text).toHaveLength(2);
  });

  it("starters/とreferences/への案内が、ある物を指している", () => {
    const missing = docs.flatMap((doc) =>
      [...read(doc).matchAll(/(?:starters|references)\/[\w-]+\.(?:js|md)/g)].map(([path]) => path).filter((path) => !existsSync(resolve(SKILL, path))).map((path) => `${doc}: ${path}`),
    );
    expect(missing).toEqual([]);
  });
});

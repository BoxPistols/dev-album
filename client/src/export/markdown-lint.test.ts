import { describe, expect, it } from "vitest";
import { findJsxTraces, findMarkdownProblems, splitFences } from "./markdown-lint";

const filler = "本文".repeat(120);
const page = (body: string) => `---\ntitle: "題"\n---\n\n# 題\n\n${filler}\n\n${body}\n`;

describe("splitFences", () => {
  it("閉じていないコードブロックの開始行を返す", () => {
    expect(splitFences("a\n```ts\nconst a = 1;\n").unclosedAt).toBe(2);
  });

  it("長いフェンスの中の短いフェンスは、閉じとして数えない", () => {
    const result = splitFences("````markdown\n```js\nx\n```\n````\n後ろの文");
    expect(result.unclosedAt).toBeNull();
    expect(result.prose).toEqual(["後ろの文"]);
  });

  it("言語名の付いた行は閉じとして数えない", () => {
    expect(splitFences("```\n```ts\n```").unclosedAt).toBeNull();
    expect(splitFences("```\n```ts").unclosedAt).toBe(1);
  });

  it("引用と箇条書きの中のフェンスも対にする", () => {
    expect(splitFences("> ```bash\n> ls\n> ```\n- 項目\n\n  ```js\n  x\n  ```").unclosedAt).toBeNull();
  });
});

describe("findMarkdownProblems", () => {
  it("崩れの無いページは問題なし", () => {
    expect(findMarkdownProblems(page("```tsx\n<div className=\"a\" />\n```"))).toEqual([]);
  });

  it("本文が短いページを見つける", () => {
    expect(findMarkdownProblems("---\ntitle: \"題\"\n---\n\n# 題\n")[0]).toMatch(/本文が短い/);
  });

  it("閉じていないコードブロックを見つける", () => {
    expect(findMarkdownProblems(page("```tsx\nconst a = 1;")).join()).toMatch(/コードブロックが閉じていない/);
  });

  it("エスケープされていないタグを見つける。エスケープ済みと行内コードは通す", () => {
    expect(findMarkdownProblems(page('<div class="flex">本文</div>')).join()).toMatch(/HTMLのタグ/);
    expect(findMarkdownProblems(page("\\<div>と`<span>`の違い"))).toEqual([]);
  });

  it("h1の無いページを見つける", () => {
    expect(findMarkdownProblems(`${filler}\n\n## 節\n`).join()).toMatch(/h1の見出しが無い/);
  });
});

describe("findJsxTraces", () => {
  it("コードブロックと行内コードの外にあるJSXの属性だけを返す", () => {
    const md = "```tsx\n<p className=\"a\" />\n```\n\n`className=`は属性です\n\n本文に漏れたclassName=\"b\"の行";
    expect(findJsxTraces(md)).toEqual(['本文に漏れたclassName="b"の行']);
  });
});

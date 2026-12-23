import { describe, expect, it } from "vitest";
import { excerpt } from "./excerpt";

const CODE = `const a = 1;
  float x = 0.0;
    x += 1.0;

  return x;
const b = 2;`;

describe("excerpt", () => {
  it("始まりと終わりの行を含めて取り出し、共通の字下げを落とす", () => {
    expect(excerpt(CODE, "float x", "return x")).toBe("float x = 0.0;\n  x += 1.0;\n\nreturn x;");
  });

  it("終わりを省くと1行だけを返す", () => {
    expect(excerpt(CODE, "const b")).toBe("const b = 2;");
  });

  it("終わりの目印は、始まりの行より後から探す", () => {
    expect(excerpt(CODE, "x += 1.0", "const")).toBe("    x += 1.0;\n\n  return x;\nconst b = 2;");
  });

  it("本文の枠に入らない行は、行末のコメントを上の行へ移す", () => {
    const long = `  float value = ${"a + ".repeat(18)}b;   // 全角の文字は2文字分として数える`;
    expect(excerpt(long, "float value")).toBe(`// 全角の文字は2文字分として数える\nfloat value = ${"a + ".repeat(18)}b;`);
  });

  it("枠に入る行と、コメントの無い長い行はそのまま返す", () => {
    const short = "float x = 1.0;   // 説明";
    const bare = `float value = ${"a + ".repeat(30)}b;`;
    expect(excerpt(short, "float x")).toBe(short);
    expect(excerpt(bare, "float value")).toBe(bare);
  });

  it.each([
    ["始まりの行が無い", "missing", "return x"],
    ["終わりの行が無い", "float x", "missing"],
    ["終わりの行が始まりより前にしか無い", "return x", "float x"],
  ])("%sなら例外にする", (_, from, to) => {
    expect(() => excerpt(CODE, from, to)).toThrow("抜き出す行が見つかりません");
  });
});

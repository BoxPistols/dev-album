import { describe, expect, it } from "vitest";

// 3Dのデモと本文のコードに入っているGLSLを、文字列のまま調べる
const files = import.meta.glob<string>(["./**/*.{js,ts,tsx}", "../../pages/threejs/**/*.{ts,tsx}", "!./**/*.test.ts"], {
  query: "?raw", import: "default", eager: true,
});

/** `name(`から始まる呼び出しの引数を、括弧の対応を数えて取り出す */
function callArguments(code: string, name: string): string[][] {
  const calls: string[][] = [];
  for (const match of code.matchAll(new RegExp(`\\b${name}\\(`, "g"))) {
    const args = [""];
    let depth = 1;
    for (let i = match.index + match[0].length; i < code.length && depth > 0; i++) {
      const c = code[i];
      if (c === "(" || c === "[") depth++;
      if (c === ")" || c === "]") depth--;
      if (c === "," && depth === 1) args.push("");
      else if (depth > 0) args[args.length - 1] += c;
    }
    calls.push(args.map((arg) => arg.trim()));
  }
  return calls;
}

describe("GLSLの書き方", () => {
  it("smoothstepの2つの境界は、小さいほうを先に書く", () => {
    // 逆の順だと、GLSLの仕様では結果が決まっていない。下がっていく形は、1.0から引いて作る
    const reversed = Object.entries(files).flatMap(([file, code]) =>
      callArguments(code, "smoothstep")
        .filter(([from, to]) => Number(from) >= Number(to))   // 変数が入った境界は数にならず、比べても当てはまらない
        .map((args) => `${file}: smoothstep(${args.join(", ")})`));
    expect(reversed).toEqual([]);
  });

  it("調べる対象のファイルがある", () => {
    expect(Object.values(files).flatMap((code) => callArguments(code, "smoothstep")).length).toBeGreaterThan(20);
  });
});

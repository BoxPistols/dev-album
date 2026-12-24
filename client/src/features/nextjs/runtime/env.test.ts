import { describe, expect, it } from "vitest";
import type { CompiledModule } from "../core/types";
import { readEnv } from "./env";

const read = (files: Record<string, string>, mode: "dev" | "production" = "dev") => {
  const modules = Object.entries(files).map(
    ([path, code]): CompiledModule => ({ path, code, directive: null, exports: [], deps: {}, size: 0 }),
  );
  const { NODE_ENV, ...rest } = readEnv(modules, mode);
  return rest;
};

describe(".envの読み方", () => {
  it("ほかの変数を、$名前と${名前}で使える", () => {
    expect(
      read({ ".env": "BASE=https://example.com\nA=$BASE/news\nB='${BASE}/x'\nC=${NONE:-代わり}\nD=\\$BASE\nE=a$NONE-b\nF=100$" }),
    ).toEqual({ BASE: "https://example.com", A: "https://example.com/news", B: "https://example.com/x", C: "代わり", D: "$BASE", E: "a-b", F: "100$" });
  });

  it("引用符とコメントを読み分ける", () => {
    expect(read({ ".env": `# 説明\nA=abc # 注\nB="abc # 値"\nC="1\\n2"\nD='1\\n2'\nE="1\n2"\nexport F= 前後 ` })).toEqual({
      A: "abc", B: "abc # 値", C: "1\n2", D: "1\\n2", E: "1\n2", F: "前後",
    });
  });

  it("手元の.env.localを優先し、あとに読む.envからも、その値が見える", () => {
    const files = {
      ".env": "NAME=既定\nBASE=x\nURL=$NAME/a",
      ".env.local": "NAME=手元\nEARLY=$BASE/b",
      ".env.development": "NAME=開発\nMODE=dev",
      ".env.production": "MODE=本番",
    };
    expect(read(files)).toEqual({ NAME: "手元", EARLY: "/b", MODE: "dev", BASE: "x", URL: "手元/a" });
    expect(read(files, "production").MODE).toBe("本番");
  });

  it("自分自身を指す値があると、そのファイルだけを読まない", () => {
    expect(read({ ".env": "A=$A\nB=1", ".env.local": "C=1" })).toEqual({ C: "1" });
  });
});

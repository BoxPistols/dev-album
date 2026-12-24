import { describe, expect, it } from "vitest";
import { codeOf, METHODS, PLACES, resultOf, STYLE_MISSIONS, usesRegistry, type Choice } from "./methods";

const ALL: Choice[] = METHODS.flatMap(({ value: method }) =>
  PLACES.flatMap(({ value: place }) => [false, true].map((registry) => ({ method, place, registry }))),
);
const at = (method: Choice["method"], place: Choice["place"], registry = false) => resultOf({ method, place, registry });

describe("見た目の書き方ごとの結果（next 16.5.3での記録）", () => {
  it("CSS ModulesとTailwindは、どこに書いても最初から色が付く", () => {
    for (const method of ["modules", "tailwind"] as const)
      for (const place of ["server", "client"] as const) expect(at(method, place)).toMatchObject({ error: null, first: true, after: true });
  });

  it("最初だけ色が無いのは、'use client'のstyled-componentsで、レジストリが無いときだけ", () => {
    expect(ALL.filter((choice) => resultOf(choice).after && !resultOf(choice).first)).toEqual([
      { method: "styled", place: "client", registry: false },
    ]);
  });

  it("止まるのは、サーバーの部品に書いたEmotionだけ", () => {
    expect(ALL.filter((choice) => resultOf(choice).error).map(({ method, place }) => `${method}/${place}`)).toEqual(["emotion/server", "emotion/server"]);
  });

  it("最初から色が付くなら、HTMLにそのCSSか、CSSのファイルへのリンクがある", () => {
    for (const choice of ALL) {
      const { first, html } = resultOf(choice);
      expect(/<style|<link/.test(html), JSON.stringify(choice)).toBe(first);
    }
  });

  it("コードは、選んだ場所と書き方に合う", () => {
    for (const choice of ALL) {
      const code = codeOf(choice);
      expect(code.startsWith('"use client";')).toBe(choice.place === "client");
      expect(code.includes("styled.p`")).toBe(usesRegistry(choice.method));
      expect(code).not.toMatch(/^\n|\n\n\n/);
    }
  });
});

describe("ミッション", () => {
  it("はじめの選び方では達成せず、どれも達成できる", () => {
    const start: Choice = { method: "modules", place: "server", registry: false };
    for (const { id, done } of STYLE_MISSIONS) {
      expect(done(start), id).toBe(false);
      expect(ALL.some(done), id).toBe(true);
    }
  });
});

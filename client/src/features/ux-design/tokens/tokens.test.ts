import { describe, expect, it } from "vitest";
import { rgbOf } from "../core/color";
import { formatDtcg, toDtcg, type Group } from "./dtcg";
import {
  INITIAL_TOKENS,
  PRIMITIVES,
  affectedComponents,
  colorOf,
  edgesOf,
  relatedTo,
} from "./graph";

const labels = (id: Parameters<typeof affectedComponents>[2]) =>
  affectedComponents(INITIAL_TOKENS, "light", id).map(({ label }) => label);

describe("トークンの参照", () => {
  it("原液を1つ変えると、3つの部品に届く", () => {
    expect(labels("blue/600")).toEqual([
      "ボタンの背景",
      "リンクの文字",
      "タブの印",
    ]);
    // ライトでは使っていない原液は、どこにも届かない
    expect(labels("blue/300")).toEqual([]);
    expect(labels("tab/indicator")).toEqual(["タブの印"]);
  });

  it("テーマを変えると、同じ用途名が別の原液を指す", () => {
    expect(colorOf(INITIAL_TOKENS, "light", "link/text")).toBe("#2563EB");
    expect(colorOf(INITIAL_TOKENS, "dark", "link/text")).toBe("#93C5FD");
  });

  it("つなぎ替えた部品だけが、変更の届く先から外れる", () => {
    const tokens = {
      ...INITIAL_TOKENS,
      components: {
        ...INITIAL_TOKENS.components,
        "tab/indicator": "color/text" as const,
      },
    };
    expect(
      affectedComponents(tokens, "light", "blue/600").map(({ id }) => id),
    ).toEqual(["button/background", "link/text"]);
  });

  it("上は参照先、下は影響の届く先", () => {
    const { up, down } = relatedTo(INITIAL_TOKENS, "light", "color/action");
    expect([...up]).toEqual(["blue/600"]);
    expect(down.size).toBe(3);
  });
});

describe("DTCG形式の書き出し", () => {
  const root = toDtcg(INITIAL_TOKENS, "light");
  const at = (path: string) =>
    path
      .split(".")
      .reduce<unknown>((node, key) => (node as Group)[key], root) as {
      $value: unknown;
    };

  it("原液は色の値、用途名と部品は参照のまま", () => {
    expect(at("blue.600")).toEqual({
      $value: {
        colorSpace: "srgb",
        components: [0.1451, 0.3882, 0.9216],
        hex: "#2563eb",
      },
    });
    expect(at("color.action").$value).toBe("{blue.600}");
    expect(at("button.background").$value).toBe("{color.action}");
  });

  it("値を持つグループが、種類を持つ", () => {
    expect((root.blue as Group).$type).toBe("color");
    expect((root.gray as Group).$type).toBe("color");
  });

  it("参照はすべて、値のある名前に着く", () => {
    for (const { from, to } of edgesOf(INITIAL_TOKENS, "light")) {
      expect(at(from.replace("/", ".")).$value).toBe(
        `{${to.replace("/", ".")}}`,
      );
      expect(at(to.replace("/", ".")).$value).toBeTruthy();
    }
  });

  it("componentsの桁を0〜255に戻すと、hexと同じ色になる", () => {
    for (const { id } of PRIMITIVES) {
      const { components } = at(id.replace("/", ".")).$value as {
        components: number[];
      };
      expect(components.map((c) => Math.round(c * 255))).toEqual(
        rgbOf(INITIAL_TOKENS.primitives[id]),
      );
    }
  });

  it("名前に、仕様が禁じる文字を使っていない", () => {
    const walk = (node: Group) => {
      for (const [name, child] of Object.entries(node)) {
        if (name.startsWith("$")) continue;
        expect(name).not.toMatch(/[{}.]/);
        if (typeof child === "object" && !("$value" in child)) walk(child);
      }
    };
    walk(root);
  });

  it("整えた文字を読み直しても、同じ中身になる", () => {
    const text = formatDtcg(root);
    expect(JSON.parse(text)).toEqual(root);
    expect(text).toContain('"components": [0.1451, 0.3882, 0.9216]');
    expect(text).toContain('"action": { "$value": "{blue.600}" }');
  });
});

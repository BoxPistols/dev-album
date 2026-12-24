import { describe, expect, it } from "vitest";
import {
  drawingOf,
  FILES,
  FIRST_LAYOUT,
  importsOf,
  loneShared,
  metMissions,
  reasonAgainst,
  violationsOf,
  type Layout,
} from "./model";

const TIDY: Layout = { ...FIRST_LAYOUT, Button: "shared", formatPrice: "shared" };

describe("importの向き", () => {
  it("上の段は下の段を読み込める", () => {
    expect(reasonAgainst("app", "cart")).toBeNull();
    expect(reasonAgainst("app", "shared")).toBeNull();
    expect(reasonAgainst("cart", "shared")).toBeNull();
    expect(reasonAgainst("cart", "cart")).toBeNull();
  });

  it("逆向きと、機能どうしは違反になる", () => {
    expect(reasonAgainst("shared", "cart")).toContain("shared");
    expect(reasonAgainst("cart", "app")).toContain("app");
    expect(reasonAgainst("products", "cart")).toContain("機能どうし");
  });
});

describe("違反", () => {
  it("はじめは4本あり、2つのファイルを移すと無くなる", () => {
    const imports = importsOf("none");
    expect(violationsOf(FIRST_LAYOUT, imports)).toHaveLength(4);
    expect(violationsOf({ ...FIRST_LAYOUT, Button: "shared" }, imports)).toMatchObject([{ from: "CartSummary", to: "formatPrice" }]);
    expect(violationsOf(TIDY, imports)).toEqual([]);
  });

  it("カートに入れる処理は、appでつなぐと違反にならない", () => {
    expect(violationsOf(TIDY, importsOf("direct"))).toMatchObject([{ from: "ProductCard", to: "useCart" }]);
    expect(violationsOf(TIDY, importsOf("via-app"))).toEqual([]);
  });

  it("使っている機能が1つだけの、sharedのファイルを見つける", () => {
    expect(loneShared(TIDY, importsOf("none"))).toEqual([]);
    expect(loneShared({ ...TIDY, useCart: "shared" }, importsOf("none"))).toEqual([{ file: "useCart", user: "cart" }]);
  });
});

describe("ミッション", () => {
  it("はじめは、どれも満たさない", () => {
    expect(metMissions(FIRST_LAYOUT, "none", false)).toEqual([]);
  });

  it("書いてある操作で、それぞれ満たす", () => {
    expect(metMissions({ ...FIRST_LAYOUT, Button: "shared" }, "none", false)).toEqual(["button"]);
    expect(metMissions(TIDY, "none", false)).toEqual(["button", "clear"]);
    expect(metMissions({ ...TIDY, CartSummary: "shared" }, "none", false)).toEqual(["button", "shared"]);
    expect(metMissions(TIDY, "direct", true)).toEqual(["button"]);
    expect(metMissions(TIDY, "via-app", true)).toEqual(["button", "clear", "cart"]);
    expect(metMissions(TIDY, "via-app", false)).not.toContain("cart");
  });
});

describe("図", () => {
  it("すべてのファイルに位置があり、ふつうの置き換えでは高さが変わらない", () => {
    const drawing = drawingOf(FIRST_LAYOUT);
    expect(Object.keys(drawing.files).sort()).toEqual(FILES.map(({ id }) => id).sort());
    expect(drawingOf(TIDY).height).toBe(drawing.height);
    expect(drawingOf({ ...TIDY, CartSummary: "shared" }).height).toBe(drawing.height);
  });
});

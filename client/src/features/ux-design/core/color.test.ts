import { describe, expect, it } from "vitest";
import {
  colorDifference,
  contrast,
  formatRatio,
  fromHsl,
  luminance,
  parseHex,
  rgbOf,
  seenAs,
  toHex,
  toHsl,
  type Rgb,
  type Vision,
} from "./color";

describe("16進の色", () => {
  it("3桁と6桁を読み、#は無くてもよい", () => {
    expect(parseHex("#fff")).toEqual([255, 255, 255]);
    expect(parseHex(" 2563EB ")).toEqual([37, 99, 235]);
  });

  it.each(["", "#12", "#12345g", "赤"])("%sは読まない", (text) => {
    expect(parseHex(text)).toBeNull();
  });

  it("HSLに直して戻しても、同じ色になる", () => {
    for (const hex of ["#2563EB", "#F97316", "#18181B", "#FFFFFF", "#16A34A"]) {
      expect(toHex(fromHsl(toHsl(rgbOf(hex))))).toBe(hex);
    }
  });
});

describe("コントラスト比（WCAG 2.2）", () => {
  it("黒と白で21、同じ色で1。入れ替えても変わらない", () => {
    const [black, white] = [rgbOf("#000"), rgbOf("#fff")];
    expect(contrast(black, white)).toBeCloseTo(21, 10);
    expect(contrast(white, black)).toBe(contrast(black, white));
    expect(contrast(white, white)).toBe(1);
  });

  it("基準のすぐ下の値を、丸めて合格に見せない", () => {
    // #777777と白は4.478…。四捨五入の「4.5」ではAAに見える
    const ratio = contrast(rgbOf("#777"), rgbOf("#fff"));
    expect(ratio).toBeLessThan(4.5);
    expect(formatRatio(ratio)).toBe("4.47:1");
    expect(formatRatio(4.499)).toBe("4.49:1");
    expect(formatRatio(4.5)).toBe("4.50:1");
  });

  it("0〜255の値では、以前の境目の0.03928と今の0.04045で結果が同じ", () => {
    // theme-contrast.test.tsは0.03928で書かれている。サイトの配色の検査と見本で、数値が食い違わない
    for (let v = 0; v < 256; v++) {
      const s = v / 255;
      const old = s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      expect(luminance([v, v, v])).toBeCloseTo(old, 12);
    }
  });
});

/** Chromium 158のEmulation.setEmulatedVisionDeficiencyで描いた画素の値 */
const CHROMIUM: [Rgb, Record<Exclude<Vision, "normal">, Rgb>][] = [
  [
    [220, 38, 38],
    {
      protan: [99, 89, 35],
      deutan: [143, 128, 27],
      tritan: [243, 0, 42],
      luminance: [114, 114, 114],
    },
  ],
  [
    [22, 163, 74],
    {
      protan: [164, 148, 66],
      deutan: [149, 137, 81],
      tritan: [0, 160, 143],
      luminance: [142, 142, 142],
    },
  ],
  [
    [37, 99, 235],
    {
      protan: [0, 118, 240],
      deutan: [0, 100, 232],
      tritan: [0, 134, 157],
      luminance: [109, 109, 109],
    },
  ],
  [
    [249, 115, 22],
    {
      protan: [154, 136, 0],
      deutan: [186, 166, 12],
      tritan: [255, 83, 99],
      luminance: [154, 154, 154],
    },
  ],
];

describe("色覚の近似", () => {
  it.each(CHROMIUM)("%sが、Chromiumの描画と±1で合う", (rgb, expected) => {
    for (const [vision, pixel] of Object.entries(expected)) {
      const mine = seenAs(rgb, vision as Vision);
      mine.forEach((v, i) =>
        expect(Math.abs(v - pixel[i]), `${vision} ${i}`).toBeLessThanOrEqual(1),
      );
    }
  });

  it("「変えない」は、そのままの色を返す", () => {
    expect(seenAs([1, 2, 3], "normal")).toEqual([1, 2, 3]);
  });
});

describe("色の差（deltaEOK）", () => {
  it("同じ色で0、白と黒で1", () => {
    expect(colorDifference(rgbOf("#2563EB"), rgbOf("#2563EB"))).toBe(0);
    expect(colorDifference(rgbOf("#000"), rgbOf("#fff"))).toBeCloseTo(1, 4);
  });

  it("赤と緑の差は、1型と2型の近似で小さくなる", () => {
    const [red, green] = [rgbOf("#DC2626"), rgbOf("#16A34A")];
    const normal = colorDifference(red, green);
    for (const vision of ["protan", "deutan"] as const) {
      expect(
        colorDifference(seenAs(red, vision), seenAs(green, vision)),
      ).toBeLessThan(normal);
    }
  });
});

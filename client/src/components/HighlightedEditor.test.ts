import { describe, expect, it } from "vitest";
import { contrast, rgbOf, type Rgb } from "@/features/ux-design/core/color";
import { CODE_THEME } from "@/lib/codeTheme";
import { MARK_STYLES, MARK_TINT } from "./editor-marks";

/** 「#rrggbb」と「rgb(r, g, b)」を読む */
function colorOf(text: string): Rgb {
  const [r, g, b] = (text.match(/\d+/g) ?? []).map(Number);
  return text.startsWith("#") ? rgbOf(text) : [r, g, b];
}

const PAPER = rgbOf("#1e1e2e");

describe("印の付いた行の読みやすさ", () => {
  const inks = CODE_THEME.styles.flatMap(({ types, style }) =>
    style.color ? [[types.join("・"), style.color] as const] : [],
  );

  it.each(Object.entries(MARK_STYLES))(
    "%s: 印の色を敷いても、コードの文字と行番号が4.5:1以上で読める",
    (_, { color }) => {
      const alpha = parseInt(MARK_TINT, 16) / 255;
      const [r, g, b] = colorOf(color).map(
        (value, i) => PAPER[i] + (value - PAPER[i]) * alpha,
      );
      const paper: Rgb = [r, g, b];
      expect(contrast(colorOf(color), paper), "行番号").toBeGreaterThanOrEqual(
        4.5,
      );
      for (const [types, ink] of inks)
        expect(
          contrast(colorOf(ink), paper),
          `${types} ${ink}`,
        ).toBeGreaterThanOrEqual(4.5);
    },
  );
});

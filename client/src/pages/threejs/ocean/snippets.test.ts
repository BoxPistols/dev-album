import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { OCEAN_STAGE, oceanScene } from "./snippets";

// oceanSceneは切り替えの組み合わせごとに違うコードを文字列で作る。
// 実行して確かめるのは実ブラウザでしかできないので、ここでは構文と、切り替えで出入りする行がそろっているかを見る
const BOOLEANS = [true, false];
const RIPPLES = [undefined, false, true];
const CASES = BOOLEANS.flatMap((reflect) =>
  BOOLEANS.flatMap((foam) => BOOLEANS.flatMap((tone) => RIPPLES.map((ripple) => ({ reflect, foam, tone, ripple })))),
);
const build = (options: (typeof CASES)[number]) => oceanScene({ segments: 128, steep: 0.8, foamAt: 0.6, ...options });
const count = (code: string, word: string) => code.split(word).length - 1;

describe("oceanScene", () => {
  it.each(CASES)("JavaScriptとして読める（映り込み$reflect・泡$foam・色の変換$tone・さざ波$ripple）", (options) => {
    expect(() => new vm.Script(OCEAN_STAGE + build(options))).not.toThrow();
  });

  it.each(CASES)("ブロックコメントを含まない（$reflect・$foam・$tone・$ripple）", (options) => {
    expect(build(options)).not.toContain("/*");
  });

  it("さざ波を省くと、ノイズのコードを入れない", () => {
    const code = build({ reflect: true, foam: true, tone: true, ripple: undefined });
    expect(code).not.toContain("fbm(");
    expect(code).not.toContain("uRipple");
    expect(code).not.toContain("NOISE_GLSL");
  });

  it.each([
    { ripple: true, value: 1 },
    { ripple: false, value: 0 },
  ])("さざ波に$rippleを渡すと、ノイズのコードを入れて強さを$valueにする", ({ ripple, value }) => {
    const code = build({ reflect: true, foam: true, tone: true, ripple });
    expect(code).toContain("const NOISE_GLSL");
    expect(code).toContain("fragmentShader: SKY_GLSL + NOISE_GLSL + `");
    expect(code).toContain("uniform float uTime, uRipple;");
    expect(code).toContain(`uRipple: { value: ${value} }`);
  });

  it.each(BOOLEANS)("色の変換が%sなら、空と海の両方のシェーダーで変換の行がそろう", (tone) => {
    const code = build({ reflect: true, foam: true, tone, ripple: true });
    const expected = tone ? 2 : 0;
    expect(count(code, "#include <tonemapping_fragment>")).toBe(expected);
    expect(count(code, "#include <colorspace_fragment>")).toBe(expected);
    expect(code).toContain(`const TONE = ${tone};`);
  });
});

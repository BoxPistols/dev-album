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
// it.eachの$キーは、直後に日本語が続くと展開されない。題名は自分で組み立てる
const label = ({ reflect, foam, tone, ripple }: (typeof CASES)[number]) => `映り込み:${reflect} 泡:${foam} 色の変換:${tone} さざ波:${ripple}`;
const count = (code: string, word: string) => code.split(word).length - 1;

describe("oceanScene", () => {
  for (const options of CASES) {
    it(`JavaScriptとして読める（${label(options)}）`, () => {
      expect(() => new vm.Script(OCEAN_STAGE + build(options))).not.toThrow();
    });

    it(`ブロックコメントを含まない（${label(options)}）`, () => {
      expect(build(options)).not.toContain("/*");
    });
  }

  it("さざ波を省くと、ノイズのコードを入れない", () => {
    const code = build({ reflect: true, foam: true, tone: true, ripple: undefined });
    expect(code).not.toContain("fbm(");
    expect(code).not.toContain("uRipple");
    expect(code).not.toContain("NOISE_GLSL");
  });

  it.each([
    [true, 1],
    [false, 0],
  ])("さざ波に%sを渡すと、ノイズのコードを入れて強さを%sにする", (ripple, value) => {
    const code = build({ reflect: true, foam: true, tone: true, ripple });
    expect(code).toContain("const NOISE_GLSL");
    expect(code).toContain("fragmentShader: SKY_GLSL + NOISE_GLSL + `");
    expect(code).toContain("uniform float uTime, uRipple;");
    expect(code).toContain(`uRipple: { value: ${value} }`);
  });

  it("空の球の中心を、毎フレームカメラの位置に合わせる", () => {
    expect(build({ reflect: true, foam: true, tone: true, ripple: undefined })).toContain(
      "onFrame.push(() => { skyMesh.position.copy(camera.position); });",
    );
  });

  it.each(BOOLEANS)("色の変換が%sなら、空と海の両方のシェーダーで変換の行がそろう", (tone) => {
    const code = build({ reflect: true, foam: true, tone, ripple: true });
    const expected = tone ? 2 : 0;
    expect(count(code, "#include <tonemapping_fragment>")).toBe(expected);
    expect(count(code, "#include <colorspace_fragment>")).toBe(expected);
    expect(code).toContain(`const TONE = ${tone};`);
  });
});

import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { BLOCK, OCEAN_STAGE, oceanScene, WAVES } from "./snippets";

// oceanSceneは切り替えの組み合わせごとに違うコードを文字列で作る。
// 実行して確かめるのは実ブラウザでしかできないので、ここでは構文と、切り替えで出入りする行がそろっているかを見る
const BOOLEANS = [true, false];
const DETAILS = [undefined, false, true];
const CASES = BOOLEANS.flatMap((reflect) =>
  BOOLEANS.flatMap((foam) => BOOLEANS.flatMap((tone) => DETAILS.map((detail) => ({ reflect, foam, tone, detail })))),
);
const build = (options: (typeof CASES)[number]) => oceanScene({ segments: 128, steep: 0.8, foamAt: 0.4, ...options });
// it.eachの$キーは、直後に日本語が続くと展開されない。題名は自分で組み立てる
const label = ({ reflect, foam, tone, detail }: (typeof CASES)[number]) => `映り込み:${reflect} 泡:${foam} 色の変換:${tone} 細部:${detail}`;
const count = (code: string, word: string) => code.split(word).length - 1;

it("水槽のように切り出す海の部品が、JavaScriptとして読める", () => {
  expect(() => new vm.Script(OCEAN_STAGE + WAVES + BLOCK)).not.toThrow();
});

describe("oceanScene", () => {
  for (const options of CASES) {
    it(`JavaScriptとして読める（${label(options)}）`, () => {
      expect(() => new vm.Script(OCEAN_STAGE + build(options))).not.toThrow();
    });

    it(`ブロックコメントを含まない（${label(options)}）`, () => {
      expect(build(options)).not.toContain("/*");
    });
  }

  it("細部を省くと、ノイズと雲のコードを入れない", () => {
    const code = build({ reflect: true, foam: true, tone: true, detail: undefined });
    expect(code).not.toContain("fbm(");
    expect(code).not.toContain("uDetail");
    expect(code).not.toContain("NOISE_GLSL");
    expect(code).not.toContain("CLOUDS_GLSL");
  });

  it.each([
    [true, 1],
    [false, 0],
  ])("細部に%sを渡すと、ノイズと雲のコードを入れて強さを%sにする", (detail, value) => {
    const code = build({ reflect: true, foam: true, tone: true, detail });
    expect(code).toContain("const NOISE_GLSL");
    expect(code).toContain("const CLOUDS_GLSL");
    expect(code).toContain("fragmentShader: WAVES_GLSL + SKY_GLSL + NOISE_GLSL + CLOUDS_GLSL + `");
    expect(code).toContain(`uDetail: { value: ${value} }`);
  });

  it("空の球の中心を、毎フレームカメラの位置に合わせる", () => {
    expect(build({ reflect: true, foam: true, tone: true, detail: undefined })).toContain(
      "onFrame.push(() => { skyMesh.position.copy(camera.position); });",
    );
  });

  it.each(BOOLEANS)("色の変換が%sなら、空と海の両方のシェーダーで変換の行がそろう", (tone) => {
    const code = build({ reflect: true, foam: true, tone, detail: true });
    const expected = tone ? 2 : 0;
    expect(count(code, "#include <tonemapping_fragment>")).toBe(expected);
    expect(count(code, "#include <colorspace_fragment>")).toBe(expected);
    expect(code).toContain(`const TONE = ${tone};`);
  });
});

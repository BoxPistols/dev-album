import { describe, expect, it } from "vitest";
import cloudsJs from "../sea/clouds.js?raw";
import skyJs from "../sea/sky.js?raw";
import waterJs from "../sea/water.js?raw";
import wavesJs from "../sea/waves.js?raw";
import oceanTs from "./Ocean.tsx?raw";
import skyTs from "./sky.ts?raw";
import wavesTs from "./waves.ts?raw";

// 空・雲・波・泡のシェーダーは、海の編の部品（プレビューの枠で動く、素のJavaScript）と、
// 実践編の部品（ページの中で動く、TypeScript）の両方に、同じ式を置いている。片方だけを直したときに、ここで見つける。

/** startで始まるテンプレート文字列の中身。書き方の違い（引用符・変数の名前・字下げ）はそろえる */
function shader(code: string, start: string): string {
  const at = code.indexOf(start);
  expect(at, `「${start}」が見つからない`).toBeGreaterThan(-1);
  const from = at + start.length;
  return code
    .slice(from, code.indexOf("`", from))
    .replace(/\$\{[^}]*\}/g, (m) => m.replace("LIGHT", "light").replace(/'/g, '"'))
    .replace(/uniform float uAgain;| \* uAgain/g, "")          // 海の編だけが持つ、何度も散った光を消してみるための切り替え
    .replace(/\s+/g, " ")
    .trim();
}

describe("海の編と実践編で、同じシェーダーを使う", () => {
  it.each([
    ["大気", skyJs, "const AIR_GLSL = `", skyTs, "const AIR_GLSL = /* glsl */ `"],
    ["大気を通る光", skyJs, "const transPass = makePass(AIR_GLSL + `", skyTs, "const TRANSMITTANCE = /* glsl */ `"],
    ["何度も散った光", skyJs, "const multiPass = makePass(AIR_GLSL + SUNLIGHT_GLSL + `", skyTs, "const MULTIPLE = /* glsl */ `"],
    ["晴れた空", skyJs, "const skyViewPass = makePass(AIR_GLSL + SUNLIGHT_GLSL + `", skyTs, "const CLEAR_SKY = /* glsl */ `"],
    ["乱数", cloudsJs, "const HASH_GLSL = `", skyTs, "const HASH_GLSL = /* glsl */ `"],
    ["雲のノイズ", cloudsJs, "const noisePass = makePass(HASH_GLSL + `", skyTs, "const NOISE = /* glsl */ `"],
    ["雲の地図", cloudsJs, "drawPass(makePass(HASH_GLSL + `", skyTs, "const CLOUD_MAP = /* glsl */ `"],
    ["雲の形", cloudsJs, "const CLOUD_GLSL = `", skyTs, "const CLOUD_GLSL = /* glsl */ `"],
    ["空の画像", cloudsJs, "const panoPass = makePass(AIR_GLSL + SUNLIGHT_GLSL + CLOUD_GLSL + `", skyTs, "const panorama = (light: boolean) => /* glsl */ `"],
    ["なめらかな引き伸ばし", cloudsJs, "const SMOOTH_GLSL = `", skyTs, "const SMOOTH_GLSL = /* glsl */ `"],
    ["泡の模様", waterJs, "drawPass(makePass(HASH_GLSL + `", oceanTs, "const FOAM = /* glsl */ `"],
    ["波を進める", wavesJs, "const evolvePass = makePass(FFT_GLSL + `", wavesTs, "const EVOLVE = /* glsl */ `"],
    ["波を足し合わせる", wavesJs, "const butterflyPass = makePass(FFT_GLSL + `", wavesTs, "const BUTTERFLY = /* glsl */ `"],
    ["波の画像", wavesJs, "const assemblePass = makePass(FFT_GLSL + `", wavesTs, "const ASSEMBLE = /* glsl */ `"],
  ])("%s", (_, sea, seaStart, island, islandStart) => {
    expect(shader(island, islandStart)).toBe(shader(sea, seaStart));
  });

  it("泡の出やすさ", () => {
    const value = (code: string) => /uFoamAt: \{ value: ([\d.]+) \}/.exec(code)?.[1];
    expect(value(wavesTs)).toBeDefined();
    expect(value(wavesTs)).toBe(value(wavesJs));
  });
});

// 海のシェーダー編のプレビューで共通に使うコード片。
// 波の式はここ1か所に置き、4ページで同じものを使う（ページごとに式が変わらないようにする）。
// プレビューは素のThree.js（グローバルのTHREE）で動くので、各デモはこの文字列をつないで1本のコードにする。

import { STAGE } from "@/features/threejs/stage";

/** 土台：データ可視化編と同じレンダラー・カメラ操作に、海を見る位置を足す */
export const OCEAN_STAGE = `${STAGE}
// ---- 海を斜め上から見る位置にカメラを置く ----
view.r = 26; view.phi = 0.98; view.theta = 0.6; view.target.set(0, 0, 0); placeCamera();
`;

/** 波の一覧と、Gerstner波のGLSL。頂点のずれと法線を一度に求める */
export const WAVES = `// ---- 波の一覧：向きx・向きz・尖り具合・波長（m） ----
const WAVES = [
  new THREE.Vector4(1.0, 0.2, 0.40, 12.0),   // 大きなうねり
  new THREE.Vector4(0.7, 0.7, 0.30, 7.0),
  new THREE.Vector4(0.2, 1.0, 0.20, 4.0),
  new THREE.Vector4(-0.5, 0.9, 0.10, 2.5),   // 小さな波
];
// ---- Gerstner波（GLSL）：頂点シェーダーの先頭に足して使う ----
const WAVES_GLSL = \`
  uniform float uTime;      // 時刻（秒）
  uniform float uSteep;     // 尖り具合の倍率
  uniform float uCount;     // 重ねる波の数
  uniform vec4 uWaves[4];
  // 波1本ぶんのずれを返し、傾き（tangent・binormal）に足し込む
  vec3 gerstner(vec4 w, float steep, vec3 p, inout vec3 tangent, inout vec3 binormal) {
    float k = 6.2831853 / w.w;                  // 波数：1mあたり何ラジアン進むか
    float c = sqrt(9.8 / k);                    // 速さ：波長が長いほど速い（深い水の波の性質）
    vec2 d = normalize(w.xy);                   // 進む向き
    float f = k * (dot(d, p.xz) - c * uTime);   // この頂点が、波のどの位置にいるか
    float a = steep / k;                        // 振幅：尖り具合と波長から決まる
    tangent += vec3(-d.x * d.x * steep * sin(f), d.x * steep * cos(f), -d.x * d.y * steep * sin(f));
    binormal += vec3(-d.x * d.y * steep * sin(f), d.y * steep * cos(f), -d.y * d.y * steep * sin(f));
    return vec3(d.x * a * cos(f), a * sin(f), d.y * a * cos(f));   // 横・縦・横
  }
  // 元の位置pから、波で動いた後の位置と法線を求める
  vec3 oceanAt(vec3 p, out vec3 n) {
    vec3 tangent = vec3(1.0, 0.0, 0.0), binormal = vec3(0.0, 0.0, 1.0), q = p;
    for (int i = 0; i < 4; i++) {
      float steep = uWaves[i].z * uSteep * step(float(i) + 0.5, uCount);   // 使わない波は0にする
      q += gerstner(uWaves[i], steep, p, tangent, binormal);
    }
    n = normalize(cross(binormal, tangent));
    return q;
  }
\`;
`;

/** 空の色（GLSL）。空の球と、海面の映り込みの両方で同じ関数を使う */
export const SKY = `// ---- 空の色（GLSL）：向きを渡すと、その方向の空の色を返す ----
const SUN = new THREE.Vector3(-0.5, 0.2, -0.8).normalize();   // 太陽の向き
const SKY_GLSL = \`
  uniform vec3 uSun;
  vec3 sky(vec3 d) {
    float h = max(d.y, 0.0);
    vec3 col = mix(vec3(0.62, 0.74, 0.84), vec3(0.10, 0.28, 0.60), pow(h, 0.5));   // 地平線→天頂
    float s = max(dot(d, uSun), 0.0);
    col += vec3(1.0, 0.82, 0.55) * (pow(s, 800.0) * 6.0 + pow(s, 10.0) * 0.3);     // 太陽と、その周りのにじみ（1を超える明るさ）
    return col;
  }
\`;
`;

/** ノイズ（GLSL）。JavaScriptで書いたfbmと同じ考え方を、画素ごとに計算する */
export const NOISE = `// ---- ノイズ（GLSL）：格子の角に乱数を置き、間をなめらかにつなぐ ----
const NOISE_GLSL = \`
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  // 細かさを倍にしながら4回重ねる（fbm）
  float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { s += a * noise(p); p *= 2.0; a *= 0.5; }
    return s;
  }
\`;
`;

interface OceanOptions {
  /** 板の一辺の分割数 */
  segments: number;
  /** 尖り具合の倍率 */
  steep: number;
  /** 空の映り込み */
  reflect: boolean;
  /** 泡 */
  foam: boolean;
  /** 泡が出はじめる高さ（m） */
  foamAt: number;
  /** トーンマッピングと色空間の変換 */
  tone: boolean;
  /** さざ波（ノイズで法線を揺らす）。省くとノイズのコードを入れない（3ページ目）。falseはコードを入れたまま強さ（uRipple）を0にする（4ページ目の切り替え） */
  ripple?: boolean;
}

const toneLines = (tone: boolean) =>
  tone
    ? `
      #include <tonemapping_fragment>
      #include <colorspace_fragment>`
    : "";

/** 空の球と海面を作るコード。3ページ目と4ページ目で使う */
export const oceanScene = ({ segments, steep, reflect, foam, foamAt, tone, ripple }: OceanOptions) => {
  const withNoise = ripple !== undefined;   // ノイズのコードを入れるか（4ページ目だけ）
  return `${WAVES}${SKY}${withNoise ? NOISE : ""}
const TONE = ${tone};   // トーンマッピングと色空間の変換
renderer.toneMapping = TONE ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
const shared = { uTime: { value: 0 }, uSun: { value: SUN } };

// ---- 空：大きな球の内側に、向きから決まる色を塗る ----
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { uSun: shared.uSun },
  vertexShader: \`
    varying vec3 vDir;
    void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }\`,
  fragmentShader: SKY_GLSL + \`
    varying vec3 vDir;
    void main() {
      gl_FragColor = vec4(sky(normalize(vDir)), 1.0);${toneLines(tone)}
    }\`,
});
const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), skyMat);
scene.add(skyMesh);
// 球の中心をカメラに合わせ続ける。中心がずれると、頂点の位置が「カメラから見た向き」と食い違い、空の太陽と海に映る太陽がずれる
onFrame.push(() => { skyMesh.position.copy(camera.position); });

// ---- 海面 ----
const SEGMENTS = ${segments};   // 板の一辺の分割数
const oceanMat = new THREE.ShaderMaterial({
  uniforms: {
    uTime: shared.uTime, uSun: shared.uSun,
    uSteep: { value: ${steep} }, uCount: { value: 4 }, uWaves: { value: WAVES },
    uReflect: { value: ${reflect ? 1 : 0} },   // 空の映り込み
    uFoam: { value: ${foam ? 1 : 0} },      // 泡
    uFoamAt: { value: ${foamAt} },   // 泡が出はじめる高さ（m）${withNoise ? `
    uRipple: { value: ${ripple ? 1 : 0} },    // さざ波` : ""}
  },
  vertexShader: WAVES_GLSL + \`
    varying vec3 vW;   // 波で動いた後の位置
    varying vec3 vN;   // 式から求めた法線
    void main() {
      vec3 n;
      vec3 q = oceanAt(position, n);
      vW = q; vN = n;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0);
    }\`,
  fragmentShader: SKY_GLSL + ${withNoise ? "NOISE_GLSL + " : ""}\`
    uniform float uReflect, uFoam, uFoamAt;${withNoise ? `
    uniform float uTime, uRipple;` : ""}
    varying vec3 vW;
    varying vec3 vN;
    void main() {
      vec3 n = normalize(vN);
      vec3 v = normalize(cameraPosition - vW);${withNoise ? `
      // さざ波：ノイズの高さを少し離れた2点と比べ、その差で法線を傾ける（有限差分）
      vec2 p = vW.xz * 1.4 + uTime * vec2(0.35, 0.2);
      float e = 0.06, h = fbm(p);
      float near = 1.0 - smoothstep(8.0, 34.0, length(cameraPosition - vW)) * 0.85;   // 遠くは模様が画素より細かくなり、ちらつくので弱める
      n = normalize(n + vec3(h - fbm(p + vec2(e, 0.0)), 0.0, h - fbm(p + vec2(0.0, e))) / e * 0.22 * near * uRipple);` : ""}
      // 水そのものの色：波の谷は暗く、峰は光が透けて明るい
      vec3 col = mix(vec3(0.005, 0.045, 0.09), vec3(0.02, 0.24, 0.26), smoothstep(-0.7, 1.0, vW.y));
      // 映り込み：視線を法線で折り返した向きの空の色を、フレネルの割合で混ぜる
      vec3 r = reflect(-v, n); r.y = abs(r.y);
      float fresnel = 0.02 + 0.98 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
      col = mix(col, sky(r), fresnel * uReflect);
      // 泡：波の峰の高い所を白くする
      float crest = vW.y${withNoise ? " + (fbm(vW.xz * 2.5 + uTime * 0.1) - 0.5) * 0.5 * uRipple" : ""};
      col = mix(col, vec3(0.9), smoothstep(uFoamAt, uFoamAt + 0.3, crest) * uFoam);
      // 板の端は地平線の色へ溶かし、海が途切れて見えないようにする
      col = mix(col, sky(normalize(vec3(-v.x, 0.0, -v.z))), smoothstep(30.0, 40.0, length(vW.xz)));
      gl_FragColor = vec4(col, 1.0);${toneLines(tone)}
    }\`,
});
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(80, 80, SEGMENTS, SEGMENTS).rotateX(-Math.PI / 2), oceanMat));
`;
};

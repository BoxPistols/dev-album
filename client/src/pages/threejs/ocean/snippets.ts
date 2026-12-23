// 海のシェーダー編のプレビューで共通に使うコード片。
// 波の式はここ1か所に置き、4ページで同じものを使う（ページごとに式が変わらないようにする）。
// プレビューは素のThree.js（グローバルのTHREE）で動くので、各デモはこの文字列をつないで1本のコードにする。

import { STAGE } from "@/features/threejs/stage";

/** 土台：データ可視化編と同じレンダラー・カメラ操作に、海を見る位置を足す */
export const OCEAN_STAGE = `${STAGE}
// ---- 海を斜め上から見る位置にカメラを置く ----
view.r = 60; view.maxR = 90; view.phi = 1.06; view.theta = 0.7; view.target.set(0, -5.5, 0); placeCamera();
`;

/** 波の一覧と、Gerstner波のGLSL。頂点のずれと法線を一度に求める */
export const WAVES = `// ---- 波の一覧：向きx・向きz・尖り具合の割合・波長（m） ----
const WAVES = [
  new THREE.Vector4(1.0, 0.2, 0.40, 12.0),   // 大きなうねり
  new THREE.Vector4(0.7, 0.7, 0.30, 7.0),
  new THREE.Vector4(0.2, 1.0, 0.20, 4.3),
  new THREE.Vector4(-0.5, 0.9, 0.10, 2.5),   // 小さな波
];
// 5本目からは式で作る。波長を少しずつ短くし、向きを風下（最初の視点では右手前）の周りに散らす
for (let i = 0; i < 12; i++) {
  const angle = 0.6 + Math.sin(i * 2.4) * 1.1;
  WAVES.push(new THREE.Vector4(Math.cos(angle), Math.sin(angle), 0.17 * Math.pow(0.96, i), 9.7 * Math.pow(0.84, i)));
}
// 使う波の尖り具合を足すと、ちょうどtotalになる倍率を求める
const steepScale = (total, count) => total / WAVES.slice(0, count).reduce((sum, w) => sum + w.z, 0);

// ---- Gerstner波（GLSL）：頂点シェーダーの先頭に足して使う ----
const WAVES_GLSL = \`
  uniform float uTime;      // 時刻（秒）
  uniform float uSteep;     // 尖り具合の倍率
  uniform float uCount;     // 重ねる波の数
  uniform vec4 uWaves[16];
  // 波1本を足す。offset：位置のずれ、rise：高さの微分（x・z）、gather：横の縮み（横のずれの微分の、符号を逆にした値。x方向・斜め・z方向）
  void addWave(vec4 wave, float steep, vec2 at, inout vec3 offset, inout vec2 rise, inout vec3 gather) {
    vec2 dir = normalize(wave.xy);                               // 進む向き
    float k = 6.2831853 / wave.w;                                // 波数：1m進むごとに増えるラジアン
    float omega = sqrt(9.8 * k);                                 // 角振動数：1秒ごとに増えるラジアン（深い水の波の性質）
    float theta = k * dot(dir, at) - omega * uTime;              // この頂点が、波のどの位置にいるか
    float up = steep * sin(theta), along = steep * cos(theta);   // 縦と、進む向き
    offset += vec3(dir.x * along, up, dir.y * along) / k;        // 振幅はsteep / k
    rise += dir * along;
    gather += up * vec3(dir.x * dir.x, dir.x * dir.y, dir.y * dir.y);
  }
  // 元の位置pから、波で動いた後の位置と法線を求める。fineより短い波は足さない
  vec3 oceanAt(vec3 p, float fine, out vec3 n) {
    vec3 offset = vec3(0.0), gather = vec3(0.0);
    vec2 rise = vec2(0.0);
    for (int i = 0; i < 16; i++) {
      float keep = fine > 0.0 ? smoothstep(fine, fine * 2.0, uWaves[i].w) : 1.0;
      float steep = uWaves[i].z * uSteep * step(float(i) + 0.5, uCount) * keep;
      addWave(uWaves[i], steep, p.xz, offset, rise, gather);
    }
    vec3 alongX = vec3(1.0 - gather.x, rise.x, -gather.y);       // 元の位置をxに進めたときの、動いた後の位置の変わり方
    vec3 alongZ = vec3(-gather.y, rise.y, 1.0 - gather.z);       // zに進めたとき
    n = normalize(cross(alongZ, alongX));
    return p + offset;
  }
\`;
`;

/** 1・2ページ目の見せ方：海を水槽のように切り出し、側面に水の断面を見せる */
export const BLOCK = `// ---- 見せ方：40m四方の海を、水槽のように切り出す ----
const SIZE = 40, DEPTH = 7;
const MOVE_GLSL = WAVES_GLSL + \`
  uniform float uHorizontal;   // 横にも動かす割合（0なら上下だけ）
  vec3 moved(vec3 p, out vec3 n) { vec3 q = oceanAt(p, 0.0, n); q.xz = mix(p.xz, q.xz, uHorizontal); return q; }
\`;
const LOOK_GLSL = \`
  const vec3 LAMP = vec3(-0.55, 0.62, -0.56);   // 照明の向き
  // 周りの明かり：向きを渡すと、その方向の色を返す（空は、この編の3ページ目で作る）
  vec3 studio(vec3 d) {
    return mix(vec3(0.50, 0.66, 0.75), vec3(0.93, 0.98, 1.0), smoothstep(0.0, 0.7, d.y)) + smoothstep(0.86, 0.99, dot(d, LAMP)) * 0.7;
  }
  // 水面の色：水そのものの色に、周りの明かりの映り込みを混ぜる
  vec3 water(vec3 p, vec3 n) {
    vec3 v = normalize(cameraPosition - p), r = reflect(-v, n); r.y = abs(r.y);
    float mirror = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 5.0);                       // 浅い角度ほど、鏡に近づく
    float back = max(dot(n, vec3(-LAMP.x, LAMP.y, -LAMP.z)), 0.0);                          // 照明の反対側を向いた斜面か
    float thin = smoothstep(-1.0, 1.4, p.y) * (0.6 + 0.4 * back);                           // 峰は水が薄く、向こう側の光が透けて明るい
    vec3 body = mix(vec3(0.005, 0.12, 0.23), vec3(0.03, 0.58, 0.64), thin);
    return mix(body, studio(r), mirror) + pow(max(dot(r, LAMP), 0.0), 420.0) * 0.8;
  }
\`;
// 背景と床：上ほど明るい濃淡と、水槽の下に落ちる影
{
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = 2; c.height = 256;
  const shade = g.createLinearGradient(0, 0, 0, 256);
  shade.addColorStop(0, '#eef4f6'); shade.addColorStop(0.6, '#c6d6dd'); shade.addColorStop(1, '#a3bac5');
  g.fillStyle = shade; g.fillRect(0, 0, 2, 256);
  scene.background = new THREE.CanvasTexture(c);
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2).translate(0, -DEPTH - 0.02, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: \`varying vec3 vP; void main() {
      float away = length(max(abs(vP.xz - vec2(3.0)) - 18.0, 0.0));   // 水槽の縁からの距離
      gl_FragColor = vec4(0.02, 0.09, 0.14, exp(-away * 0.22) * 0.55);
    }\`,
  })));
}
// 側面：4枚の壁を立て、上の端だけを波に合わせて動かす
function addWalls(uniforms, segments) {
  const wall = new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide,
    vertexShader: MOVE_GLSL + \`
      varying vec3 vW; varying float vTop;
      void main() {
        vec3 n, p = (modelMatrix * vec4(position.x, 0.0, position.z, 1.0)).xyz, q = moved(p, n);
        vTop = q.y;                                  // この位置の水面の高さ
        vW = position.y > 0.0 ? q : vec3(p.x, -\${DEPTH}.0, p.z);   // 上の端は水面に、下の端は底に合わせる
        gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
      }\`,
    fragmentShader: LOOK_GLSL + \`
      varying vec3 vW; varying float vTop;
      void main() {
        float depth = vTop - vW.y;                   // 水面からの深さ。深いほど光が届かず暗い
        vec3 col = mix(vec3(0.02, 0.10, 0.20), vec3(0.10, 0.62, 0.66), exp(-depth * 0.42));
        vec3 n = normalize(cross(dFdx(vW), dFdy(vW))), v = normalize(cameraPosition - vW);
        col = mix(col, studio(reflect(-v, n)), 0.04 + 0.5 * pow(1.0 - abs(dot(n, v)), 5.0));
        gl_FragColor = vec4(mix(col, vec3(0.85, 0.97, 0.98), (1.0 - smoothstep(0.0, 0.10, depth)) * 0.8), 1.0);   // 水面との境目の、細い光
      }\`,
  });
  const plane = new THREE.PlaneGeometry(SIZE, 1, segments, 1).translate(0, 0, SIZE / 2);
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(plane, wall); m.rotation.y = i * Math.PI / 2; scene.add(m); }
}
`;

/** 空の色（GLSL）。空の球と、海面の映り込みの両方で同じ関数を使う */
export const SKY = `// ---- 空の色（GLSL）：向きを渡すと、その方向の空の色を返す ----
const SUN = new THREE.Vector3(-0.5, 0.17, -0.8).normalize();   // 太陽の向き
const SKY_GLSL = \`
  uniform vec3 uSun;
  vec3 sky(vec3 d) {
    float h = max(d.y, 0.0), s = max(dot(d, uSun), 0.0);                                  // h：高さ、s：太陽の向きにどれだけ近いか
    vec3 low = mix(vec3(0.28, 0.40, 0.54), vec3(0.95, 0.48, 0.20), pow(s, 6.0));          // 地平線：太陽に近いほど橙色
    vec3 col = mix(low, vec3(0.035, 0.10, 0.27), 1.0 - exp(-h * 5.0));                    // 地平線から天頂へ
    return col + vec3(1.0, 0.76, 0.46) * (pow(s, 9000.0) * 150.0 + pow(s, 200.0) * 0.8);  // 太陽と、周りのにじみ（1を超える明るさ）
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
  // 細かさを倍にしながら4回重ねる（fbm）。毎回向きも回して、格子の並びが目立たないようにする
  float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
    return s;
  }
\`;
`;

/** 雲（GLSL）。空の関数に、ノイズで作る薄い雲を重ねる */
export const CLOUDS = `// ---- 雲（GLSL）：空の高い所に水平な板があると考え、視線が当たる場所のノイズを雲の濃さにする ----
const CLOUDS_GLSL = \`
  uniform float uDetail;   // 細部の強さ（0なら雲・さざ波・泡の模様を消す）
  vec3 skyWithClouds(vec3 d) {
    vec2 p = d.xz / (d.y + 0.12) * 1.3 + uTime * 0.006;   // 視線が板に当たる場所。0.12は、地平線で無限に遠くならないようにする値
    float n = fbm(p + fbm(p * 2.0) * 0.6);                // ノイズの座標をノイズでずらすと、風に流されたような形になる
    float cover = smoothstep(0.42, 0.78, n) * smoothstep(0.0, 0.18, d.y) * uDetail;
    float open = n - fbm(p + uSun.xz * 0.12);             // 太陽の側が薄い所ほど、光が届いて明るい
    vec3 lit = mix(vec3(0.20, 0.23, 0.31), vec3(0.85, 0.60, 0.44), clamp(0.5 + open * 3.5, 0.0, 1.0));
    lit += pow(max(dot(d, uSun), 0.0), 14.0) * vec3(0.9, 0.5, 0.25);   // 太陽の近くでは、雲を透けた光が加わる
    return mix(sky(d), lit, cover * 0.85);
  }
\`;
`;

interface OceanOptions {
  /** 板の一辺の分割数 */
  segments: number;
  /** 尖り具合の合計 */
  steep: number;
  /** 空の映り込み */
  reflect: boolean;
  /** 泡 */
  foam: boolean;
  /** 泡が出はじめる高さ（m） */
  foamAt: number;
  /** トーンマッピングと色空間の変換 */
  tone: boolean;
  /**
   * 細部（ノイズで作るさざ波・泡の模様・雲）。
   * 省くとノイズのコードを入れない（3ページ目）。falseはコードを入れたまま、強さ（uDetail）を0にする（4ページ目の切り替え）
   */
  detail?: boolean;
}

const TONE_LINES = `
      #include <tonemapping_fragment>
      #include <colorspace_fragment>`;

/** ノイズを使わない海（3ページ目）の、フラグメントシェーダーで差し替わる部分 */
const PLAIN = {
  glsl: "SKY_GLSL",
  sky: "sky",
  ripple: "",
  foam: `
      // 泡：波の峰の高い所を白くする
      float foam = smoothstep(uFoamAt, uFoamAt + 0.35, vW.y);`,
};

/** ノイズで細部を足した海（4ページ目） */
const DETAILED = {
  glsl: "SKY_GLSL + NOISE_GLSL + CLOUDS_GLSL",
  sky: "skyWithClouds",
  ripple: `
      // さざ波：ノイズの高さを少し離れた2点と比べ、その差で法線を傾ける（有限差分）
      vec2 p = vP * 1.4 + uTime * vec2(0.35, 0.2);
      float e = 0.06, h = fbm(p), near = exp(-dist * 0.035);   // 遠くは模様が画素より細かくなり、ちらつくので弱める
      float dx = h - fbm(p + vec2(e, 0.0)), dz = h - fbm(p + vec2(0.0, e));
      n = normalize(n + vec3(dx, 0.0, dz) / e * 0.13 * near * uDetail);`,
  foam: `
      // 泡：波の峰の高い所を白くする。しきい値をノイズでずらして縁を不揃いにし、中にも穴をあける
      float lace = fbm(vP * 3.1 + uTime * 0.12);
      float foam = smoothstep(uFoamAt, uFoamAt + 0.35, vW.y + (lace - 0.5) * 1.1 * uDetail);
      foam *= mix(1.0, smoothstep(0.30, 0.62, lace), uDetail);`,
};

/** 空の球と海面を作るコード。3ページ目と4ページ目で使う */
export const oceanScene = ({ segments, steep, reflect, foam, foamAt, tone, detail }: OceanOptions) => {
  const part = detail === undefined ? PLAIN : DETAILED;
  const noise = detail === undefined ? "" : NOISE + CLOUDS;
  const detailUniform = detail === undefined ? "" : `, uDetail: { value: ${detail ? 1 : 0} }`;
  const toneLines = tone ? TONE_LINES : "";
  return `${WAVES}${SKY}${noise}
const TONE = ${tone};   // トーンマッピングと色空間の変換
renderer.toneMapping = TONE ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
camera.far = 2000; camera.updateProjectionMatrix();
const shared = { uTime: { value: 0 }, uSun: { value: SUN }${detailUniform} };

// ---- 空：大きな球の内側に、向きから決まる色を塗る。最初に描き、海面をその上に重ねる ----
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: false,
  uniforms: shared,
  vertexShader: \`
    varying vec3 vDir;
    void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }\`,
  fragmentShader: 'uniform float uTime;' + ${part.glsl} + \`
    varying vec3 vDir;
    void main() {
      gl_FragColor = vec4(${part.sky}(normalize(vDir)), 1.0);${toneLines}
    }\`,
});
const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), skyMat);
skyMesh.renderOrder = -1;
scene.add(skyMesh);
// 球の中心をカメラに合わせ続ける。中心がずれると、頂点の位置が「カメラから見た向き」と食い違い、空の太陽と海に映る太陽がずれる
onFrame.push(() => { skyMesh.position.copy(camera.position); });

// ---- 海面 ----
const SEGMENTS = ${segments};   // 板の一辺の分割数
const oceanMat = new THREE.ShaderMaterial({
  uniforms: {
    ...shared,
    uSteep: { value: steepScale(${steep}, 16) }, uCount: { value: 16 }, uWaves: { value: WAVES },
    uReflect: { value: ${reflect ? 1 : 0} },   // 空の映り込み
    uFoam: { value: ${foam ? 1 : 0} },      // 泡
    uFoamAt: { value: ${foamAt} },   // 泡が出はじめる高さ（m）
  },
  vertexShader: WAVES_GLSL + \`
    varying vec3 vW;   // 波で動いた後の位置
    varying vec2 vP;   // 動く前の位置
    void main() {
      // 一辺が-1〜1の板を、カメラを中心に700m先まで広げる。手前ほど頂点を密に集め、水平線の近くは粗くする
      float r = max(abs(position.x), abs(position.z));                     // 板の中心から縁まで（0〜1）
      float reach = 700.0 * (exp(r * 4.5) - 1.0) / (exp(4.5) - 1.0);       // カメラからの距離（m）
      vP = position.xz / max(r, 1e-4) * reach + cameraPosition.xz;
      float gap = (reach + 8.0) * 9.0 / \${SEGMENTS}.0;                     // この距離での、隣の頂点との間隔（m）
      vec3 n;
      vW = oceanAt(vec3(vP.x, 0.0, vP.y), gap, n);                         // 間隔より短い波は折れ線になるので、足さない
      gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
    }\`,
  fragmentShader: WAVES_GLSL + ${part.glsl} + \`
    uniform float uReflect, uFoam, uFoamAt;
    varying vec3 vW;
    varying vec2 vP;
    void main() {
      vec3 toEye = cameraPosition - vW, n;
      float dist = length(toEye);
      vec3 v = toEye / dist;                               // 面からカメラへの向き
      oceanAt(vec3(vP.x, 0.0, vP.y), dist * 0.012, n);     // 法線は画素ごとに求める。頂点が粗い所でも、短い波の陰影が出る${part.ripple}
      // 水そのものの色：波の谷は暗く、峰は水が薄いので明るい。太陽に向かって見ると、峰を光が透ける
      float thin = smoothstep(-0.6, 0.9, vW.y);
      vec3 col = mix(vec3(0.003, 0.018, 0.036), vec3(0.006, 0.070, 0.090), thin);
      col += vec3(0.02, 0.17, 0.14) * thin * thin * pow(max(dot(uSun, -v), 0.0), 4.0);
      // 映り込み：視線を法線で折り返した向きの空の色を、フレネルの割合で混ぜる
      vec3 r = reflect(-v, n);
      r.y = abs(r.y);
      float fresnel = 0.02 + 0.98 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
      col = mix(col, ${part.sky}(normalize(r)), fresnel * uReflect);${part.foam}
      col = mix(col, vec3(0.66, 0.60, 0.56), foam * uFoam);
      // 遠くは、間にある空気でかすみ、水平線の空の色に近づく
      col = mix(col, sky(normalize(vec3(-v.x, 0.0, -v.z))), 1.0 - exp(-dist * 0.0032));
      gl_FragColor = vec4(col, 1.0);${toneLines}
    }\`,
});
const ocean = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, SEGMENTS, SEGMENTS).rotateX(-Math.PI / 2), oceanMat);
ocean.frustumCulled = false;   // 位置はシェーダーの中で決まるので、板の大きさによる「画面の外」の判定を止める
scene.add(ocean);
`;
};

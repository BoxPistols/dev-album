// 波：風から数万本の波の強さを決め、逆FFTでまとめて、高さ・傾き・泡の画像にする。
// 計算の中身は「風から波を作る（FFT）」で1つずつ作る。
import * as THREE from "three";
import { drawPass, makePass, type Uniforms } from "./passes";

/** 波を決める値 */
export interface Wind {
  /** 風速（m/s） */
  wind: number;
  /** 風が吹き渡る距離（km）。長いほど、大きな波に育つ */
  fetch: number;
  /** 遠くの嵐から届く、長い波の高さ（m） */
  swell: number;
}

const PATCH = [250, 41, 7];            // 大・中・小の3枚。1枚が表す海の一辺（m）
const CUT = [0, 0.92, 5.4, 1e9];       // 受け持つ波の細かさの境目（波数）。同じ波を2枚で数えない

// 風速(m/s)と、風が吹き渡る距離(m)から、角周波数wの波の強さを返す（JONSWAPスペクトル）
function jonswap(w: number, wind: number, fetch: number) {
  const peakW = 22 * Math.cbrt(9.81 * 9.81 / (wind * fetch));                  // いちばん強い波の揺れの速さ
  const alpha = 0.076 * Math.pow(wind * wind / (fetch * 9.81), 0.22);
  const s = w <= peakW ? 0.07 : 0.09;
  const sharp = Math.exp(-((w - peakW) ** 2) / (2 * s * s * peakW * peakW));   // 山の頂上の近くだけで、1に近づく値
  const power = alpha * 9.81 ** 2 / w ** 5 * Math.exp(-1.25 * (peakW / w) ** 4) * 3.3 ** sharp;
  return { power, peakW };
}

// 風の向きからのずれ角で、波を配る割合。大きな波ほど向きがそろい、細かい波ほど散らばる
function spread(angle: number, ratio: number) {
  const b = ratio < 0.95 ? 2.61 * Math.max(0.56, ratio) ** 1.3
    : ratio < 1.6 ? 2.28 * ratio ** -1.3 : 10 ** (-0.4 + 0.8393 * Math.exp(-0.567 * Math.log(ratio * ratio)));
  return b / (2 * Math.tanh(b * Math.PI)) / Math.cosh(b * angle) ** 2;
}

// 毎回同じ並びになる乱数。開き直しても同じ海になる
function seededRandom(seed: number) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 時刻0の波（波ごとの大きさとずれ）を1枚の表に入れる。3枚分を横に並べる */
function fillSpectrum(out: Float32Array, n: number, { wind, fetch, swell }: Wind, dir = 0.5, swellDir = -0.5) {
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), reach = Math.min(fetch, 2.32 * wind * wind) * 1000;   // 弱い風の波は、短い距離で育ちきる
  // うねり（向きのそろった長い波）を配る割合。波長100mの前後にある、数本の波が受け持つ
  const long = 2 * Math.PI / 100, longX = long * Math.cos(swellDir), longZ = long * Math.sin(swellDir);
  const share = (kx: number, kz: number) => Math.exp(-1250 * Math.hypot(kx - longX, kz - longZ) ** 2);
  let total = 0;
  for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) total += share(i * 2 * Math.PI / PATCH[0], j * 2 * Math.PI / PATCH[0]);
  for (let c = 0; c < 3; c++) {
    const random = seededRandom(7 + c * 101), dk = 2 * Math.PI / PATCH[c], h0 = new Float32Array(n * n * 2);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const r = Math.sqrt(-2 * Math.log(1 - random())), a = 2 * Math.PI * random();   // 平均0・ばらつき1の乱数の組
      const kx = (i < n / 2 ? i : i - n) * dk, kz = (j < n / 2 ? j : j - n) * dk, k = Math.hypot(kx, kz);
      if (k < CUT[c] || k >= CUT[c + 1] || k < 1e-4 || k > dk * n * 0.45) continue;
      const w = Math.sqrt(9.81 * k + 7.4e-5 * k ** 3);                 // 波の揺れの速さを決める式（7.4e-5の項は、細かい波に効く表面張力）
      const dwdk = (9.81 + 2.22e-4 * k * k) / (2 * w), angle = Math.atan2(kz, kx), sea = jonswap(w, wind, reach);
      const s = sea.power * spread(wrap(angle - dir), w / sea.peakW);
      const size = r * Math.sqrt(s * dwdk / k / 2) * dk / Math.SQRT2;   // 強さを、この1マス分の振幅に直す
      const far = c ? 0 : swell / 4 * Math.sqrt(share(kx, kz) / total / 2), both = Math.hypot(size, far);   // うねりは、高さがswell(m)になる振幅にする
      h0[(j * n + i) * 2] = both * Math.cos(a);
      h0[(j * n + i) * 2 + 1] = both * Math.sin(a);
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {          // 逆向きの波も隣に入れておく（結果を実数にするため）
      const a = (j * n + i) * 2, b = (((n - j) % n) * n + ((n - i) % n)) * 2, q = (j * n * 3 + c * n + i) * 4;
      out[q] = h0[a];
      out[q + 1] = h0[a + 1];
      out[q + 2] = h0[b];
      out[q + 3] = -h0[b + 1];
    }
  }
}

const complex = (n: number) => /* glsl */ `
  #define TAU 6.28318531
  const int N = ${n};
  layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;
  vec2 cmul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }   // 複素数の掛け算
  vec2 mulI(vec2 a) { return vec2(-a.y, a.x); }                                             // iを掛ける
`;

// 時刻tの波：波ごとに、決まった速さで位相を回す
const EVOLVE = /* glsl */ `
  uniform sampler2D tH0; uniform float uTime; uniform vec3 uPatch;
  void main() {
    ivec2 id = ivec2(gl_FragCoord.xy); int c = id.x / N; ivec2 n = ivec2(id.x - c * N, id.y);
    n -= N * ivec2(greaterThanEqual(n, ivec2(N / 2)));
    vec2 k = TAU * vec2(n) / uPatch[c]; float len = length(k);
    o0 = o1 = vec4(0.0);
    if (len < 1e-4) return;
    vec4 h0 = texelFetch(tH0, id, 0);
    float w = sqrt(9.81 * len + 7.4e-5 * len * len * len) * uTime;
    vec2 e = vec2(cos(w), -sin(w));                                      // 符号を逆にすると、波が風上へ進んでしまう
    vec2 h = cmul(h0.xy, e) + cmul(h0.zw, vec2(e.x, -e.y)), ih = mulI(h), d = k / len;
    // 実数になる結果を2つずつ、1つの複素数に詰める。8種類の量が、2枚の画像で一度に求まる
    o0 = vec4(ih * d.x + mulI(ih * d.y), h - mulI(h) * (k.x * d.y));                    // 横のずれx・z、高さ・ずれの傾きxz
    o1 = vec4(ih * k.x + mulI(ih * k.y), -h * (k.x * d.x) - mulI(h) * (k.y * d.y));      // 高さの傾きx・z、ずれの傾きxx・zz
  }`;

// 逆FFTの1段：離れた2点を組み合わせて足す。横にlog2(N)回、縦にlog2(N)回くり返す
const BUTTERFLY = /* glsl */ `
  uniform sampler2D tA, tB; uniform int uHalf; uniform bool uVertical;
  void main() {
    ivec2 id = ivec2(gl_FragCoord.xy);                                 // いま書いている画素
    int base = uVertical ? 0 : id.x / N * N, i = uVertical ? id.y : id.x - base;
    int j = i / (2 * uHalf) * uHalf + i % uHalf;
    ivec2 p = uVertical ? ivec2(id.x, j) : ivec2(base + j, id.y);      // 組にする1点目
    ivec2 q = p + (uVertical ? ivec2(0, N / 2) : ivec2(N / 2, 0));     // 2点目は、画像の半分だけ先
    float a = TAU * float(i % (2 * uHalf)) / float(2 * uHalf);
    vec2 w = vec2(cos(a), sin(a));                                     // 2点目を、この角度だけ回してから足す
    vec4 b0 = texelFetch(tA, q, 0), b1 = texelFetch(tB, q, 0);
    o0 = texelFetch(tA, p, 0) + vec4(cmul(w, b0.xy), cmul(w, b0.zw));
    o1 = texelFetch(tB, p, 0) + vec4(cmul(w, b1.xy), cmul(w, b1.zw));
  }`;

// まとめ：3枚に分け、位置のずれ・傾き・泡にする
const ASSEMBLE = /* glsl */ `
  uniform sampler2D tA, tB, tPrev; uniform int uIndex; uniform float uChop, uDt, uKeep, uFoamAt;
  void main() {
    ivec2 id = ivec2(gl_FragCoord.xy), p = id + ivec2(uIndex * N, 0);
    vec4 a = texelFetch(tA, p, 0), b = texelFetch(tB, p, 0);
    vec2 s = 1.0 + uChop * b.zw;
    float area = s.x * s.y - uChop * uChop * a.w * a.w;                  // 面の縮み具合。負なら折りたたまれている
    float foam = texelFetch(tPrev, id, 0).a * uKeep;                     // 前のフレームの泡を、少しずつ薄める
    foam = clamp(foam + max(0.0, uFoamAt - area) * 20.0 * uDt, 0.0, 1.0);
    vec2 slope = b.xy / max(s, 0.25);
    o0 = vec4(a.x * uChop, a.z, a.y * uChop, uIndex == 2 ? 0.0 : foam);
    o1 = vec4(slope, slope * slope);                                     // 傾きと、その2乗。縮小した画像から、ばらつきを求めるのに使う
  }`;

/** 波の画像を引くGLSL */
export const waveGlsl = (n: number) => /* glsl */ `
  uniform sampler2D tDisp0, tDisp1, tDisp2, tSlope0, tSlope1, tSlope2; uniform vec3 uPatch, uUse;
  // size(m)より細かい波は、なめらかにならした画像（ミップマップ）から引く
  float lodFor(float size, float patchSize) { return max(0.0, log2(size * ${n}.0 / patchSize)); }
  vec3 waveAt(vec2 p, float size) {
    return textureLod(tDisp0, p / uPatch.x, lodFor(size, uPatch.x)).xyz * uUse.x
      + textureLod(tDisp1, p / uPatch.y, lodFor(size, uPatch.y)).xyz * uUse.y + textureLod(tDisp2, p / uPatch.z, lodFor(size, uPatch.z)).xyz * uUse.z;
  }
`;

export type Waves = ReturnType<typeof createWaves>;

/** 波の画像を作る。lightがtrueなら、画像の一辺を半分にする */
export function createWaves(gl: THREE.WebGLRenderer, light: boolean) {
  const n = light ? 128 : 256;                                         // 画像の一辺（2のべき乗）
  const type = gl.extensions.has("EXT_color_buffer_float") ? THREE.FloatType : THREE.HalfFloatType;   // 32ビットの小数で描けるか
  const spectrum = new THREE.DataTexture(new Float32Array(n * 3 * n * 4), n * 3, n, THREE.RGBAFormat, THREE.FloatType);
  const workTarget = () => new THREE.WebGLRenderTarget(n * 3, n, {
    count: 2, type, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false,
  });
  const waveTarget = () => new THREE.WebGLRenderTarget(n, n, {
    count: 2, type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
    wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, anisotropy: 8,
  });
  let work = workTarget(), spare = workTarget();
  const waves = PATCH.map(() => [waveTarget(), waveTarget()]);         // 泡は前のフレームを読むので、2組を交互に使う
  const all = [work, spare, ...waves.flat()];

  const evolve = makePass(complex(n) + EVOLVE, { tH0: { value: spectrum }, uTime: { value: 0 }, uPatch: { value: new THREE.Vector3(...PATCH) } });
  const butterfly = makePass(complex(n) + BUTTERFLY, { tA: { value: null }, tB: { value: null }, uHalf: { value: 1 }, uVertical: { value: false } });
  const assemble = makePass(complex(n) + ASSEMBLE, {
    tA: { value: null }, tB: { value: null }, tPrev: { value: null },
    uIndex: { value: 0 }, uChop: { value: 1 }, uDt: { value: 0 }, uKeep: { value: 1 }, uFoamAt: { value: 0.766 },   // 泡が海を覆う割合が、風速から求める観測の式に近づく値
  });
  // 海面のシェーダーが読む値
  const uniforms: Uniforms = {
    tDisp0: { value: null }, tDisp1: { value: null }, tDisp2: { value: null },
    tSlope0: { value: null }, tSlope1: { value: null }, tSlope2: { value: null },
    uPatch: { value: new THREE.Vector3(...PATCH) }, uUse: { value: new THREE.Vector3(1, 1, 1) },
    uCrest: { value: 1 }, uStreak: { value: 0 },                       // 波の峰の高さの目安（m）、強い風で泡が筋になる割合
  };

  let current = "", side = 0;
  /** keepは、前の泡を残す割合。0なら、泡の無い海から始める */
  function step(time: number, dt: number, keep = Math.exp(-dt * 0.3)) {
    evolve.uniforms.uTime.value = time;
    drawPass(gl, evolve, work);
    for (const vertical of [false, true]) for (let half = 1; half < n; half *= 2) {
      Object.assign(butterfly.uniforms.tA, { value: work.textures[0] });
      Object.assign(butterfly.uniforms.tB, { value: work.textures[1] });
      butterfly.uniforms.uHalf.value = half;
      butterfly.uniforms.uVertical.value = vertical;
      drawPass(gl, butterfly, spare);
      [work, spare] = [spare, work];
    }
    const u = assemble.uniforms;
    u.tA.value = work.textures[0];
    u.tB.value = work.textures[1];
    u.uDt.value = dt;
    u.uKeep.value = keep;
    waves.forEach((pair, c) => {
      u.uIndex.value = c;
      u.tPrev.value = pair[side].textures[0];
      drawPass(gl, assemble, pair[1 - side]);
      uniforms[`tDisp${c}`].value = pair[1 - side].textures[0];
      uniforms[`tSlope${c}`].value = pair[1 - side].textures[1];
    });
    side = 1 - side;
  }

  return {
    n,
    uniforms,
    /** 波を1フレーム進める。風が変わったときだけ、波の強さの表を作り直す */
    update(wind: Wind, time: number, dt: number) {
      const key = [wind.wind, wind.fetch, wind.swell].join();
      if (key !== current) {
        fillSpectrum(spectrum.image.data as Float32Array, n, wind);
        spectrum.needsUpdate = true;
        const fetch = Math.min(wind.fetch, 2.32 * wind.wind ** 2);
        uniforms.uCrest.value = Math.max(0.15, Math.hypot(0.0072 * Math.sqrt(fetch) * wind.wind, wind.swell * 0.3));
        uniforms.uStreak.value = THREE.MathUtils.smoothstep(wind.wind, 11, 19);
        // 最初と、止めている間に風が変わったときは、少し前の時刻から計算して、泡をためておく
        if (!current || dt === 0) for (let i = 6; i > 0; i--) step(time - i * 0.5, 0.5, i === 6 ? 0 : undefined);
        current = key;
      }
      step(time, dt);
    },
    /** GPUに置いた画像とシェーダーを捨てる。もう一度updateを呼ぶと、最初から作り直す */
    dispose() {
      current = "";
      [...all, spectrum, evolve, butterfly, assemble].forEach((item) => item.dispose());
    },
  };
}

// 空と雲：太陽の高さから、空の色・雲・海に届く光を計算し、横長の1枚の画像に描いておく。
// 背景・水面の映り込み・物を照らす光のすべてに、同じ画像を使う。計算の中身は「空と雲を計算で描く」で1つずつ作る。
import * as THREE from "three";
import { drawPass, hdrTarget, makePass, type Uniforms } from "./passes";

/** 空の見た目を決める値 */
export interface Weather {
  /** 太陽の高さ（度）。0で水平線、マイナスで沈んだ後 */
  sun: number;
  /** 太陽の方角（度） */
  azimuth: number;
  /** 雲の量（0〜1） */
  cover: number;
  /** もやの濃さ（1が晴れた日） */
  haze: number;
}

/** 計算の上での太陽の明るさ。空・海面・物に当たる光で、同じ値を使う */
export const SUN_POWER = 20;

export const AIR_GLSL = /* glsl */ `
  #define PI 3.14159265
  #define TAU 6.28318531
  const float R_GROUND = 6360.0, R_TOP = 6460.0;   // 地面と、大気の上端の半径
  uniform float uHaze;                             // もやの濃さ（1が晴れた日）
  // 球と視線の交点までの距離（近い方, 遠い方）。当たらなければ(-1, -1)
  vec2 hitSphere(vec3 o, vec3 d, float r) {
    float b = dot(o, d), c = dot(o, o) - r * r, h = b * b - c;
    if (h < 0.0) return vec2(-1.0);
    h = sqrt(h);
    return vec2(-b - h, -b + h);
  }
  // 高さh(km)の空気が光を散らす量と、失わせる量（1kmあたり）
  void medium(float h, out vec3 rayleigh, out float mie, out vec3 extinction) {
    rayleigh = vec3(5.802, 13.558, 33.1) * 1e-3 * exp(-h / 8.0);   // 空気の分子：青いほど強く散らす
    mie = 3.996e-3 * uHaze * exp(-h / 1.2);                        // ちり・水滴：色によらず、前へ散らす
    vec3 ozone = vec3(0.650, 1.881, 0.085) * 1e-3 * max(0.0, 1.0 - abs(h - 25.0) / 15.0);
    extinction = rayleigh + mie * 1.11 + ozone;                    // ちりは、散らした分の約1割を吸う。オゾンは吸うだけ
  }
  // 散った光の、向きごとの割合（位相関数）。cは、視線と太陽の向きのなす角の余弦（太陽を見ているとき1）
  float phaseR(float c) { return 0.0596831 * (1.0 + c * c); }
  float phaseM(float c, float g) { float k = 1.0 + g * g - 2.0 * g * c; return 0.0795775 * (1.0 - g * g) / (k * sqrt(k)); }
  // 表の引き方：横が太陽の高さ、縦が高度
  vec2 lutUv(float mu, float h) { return vec2(0.5 + 0.5 * mu, clamp(h / 100.0, 0.0, 1.0)); }
  // 空の画像の引き方：横が方位、縦が仰角。変化の大きい地平線の近くほど、細かく持つ
  vec2 skyUv(vec3 d) {
    return vec2(atan(d.z, d.x) / TAU + 0.5, sqrt(clamp(asin(clamp(d.y, 0.0, 1.0)) / (0.5 * PI), 0.0, 1.0)));
  }
  vec3 skyDir(vec2 uv) {
    float a = (uv.x - 0.5) * TAU, e = uv.y * uv.y * 0.5 * PI;
    return vec3(cos(a) * cos(e), sin(e), sin(a) * cos(e));
  }
`;
const SUNLIGHT_GLSL = /* glsl */ `
  uniform sampler2D tTrans, tMulti; uniform vec3 uSun;
  // 点pに届く太陽の光。大気で失われた分を、表1から引く
  vec3 sunLight(vec3 p, vec3 sun) { float r = length(p); return textureLod(tTrans, lutUv(dot(p, sun) / r, r - R_GROUND), 0.0).rgb; }
`;

// 表1：その高度から太陽までの間に、光がどれだけ残るか
const TRANSMITTANCE = /* glsl */ `
  in vec2 vUv; out vec4 o;
  void main() {
    float mu = vUv.x * 2.0 - 1.0;
    vec3 p = vec3(0.0, R_GROUND + vUv.y * 100.0 + 0.001, 0.0), d = vec3(sqrt(max(0.0, 1.0 - mu * mu)), mu, 0.0), depth = vec3(0.0);
    if (hitSphere(p, d, R_GROUND).x > 0.0) { o = vec4(0.0); return; }   // 地面に隠れて、太陽が見えない
    float dt = hitSphere(p, d, R_TOP).y / 48.0;
    for (int i = 0; i < 48; i++) {
      vec3 r, e; float m;
      medium(length(p + d * (float(i) + 0.5) * dt) - R_GROUND, r, m, e);
      depth += e * dt;
    }
    o = vec4(exp(-depth), 1.0);   // 通り抜ける空気が厚いほど、指数関数で減る
  }`;

// 表2：何度も散ってから届く光。1回目の散乱だけでは空が暗く、日の入りのころは青みも足りなくなる
const MULTIPLE = /* glsl */ `
  in vec2 vUv; out vec4 o;
  void main() {
    float mu = vUv.x * 2.0 - 1.0;
    vec3 p0 = vec3(0.0, R_GROUND + vUv.y * 100.0 + 0.001, 0.0), sun = vec3(sqrt(max(0.0, 1.0 - mu * mu)), mu, 0.0);
    vec3 second = vec3(0.0), again = vec3(0.0);
    for (int i = 0; i < 64; i++) {                                       // 全方向へ64本、視線を飛ばす
      float y = 1.0 - (float(i) + 0.5) / 32.0, a = float(i) * 2.39996323;
      vec3 d = vec3(cos(a) * sqrt(1.0 - y * y), y, sin(a) * sqrt(1.0 - y * y)), T = vec3(1.0);
      vec2 g = hitSphere(p0, d, R_GROUND); float len = g.x > 0.0 ? g.x : hitSphere(p0, d, R_TOP).y, dt = len / 20.0, c = dot(d, sun);
      for (int j = 0; j < 20; j++) {
        vec3 p = p0 + d * (float(j) + 0.5) * dt, r, e; float m;
        medium(length(p) - R_GROUND, r, m, e);
        vec3 pass = exp(-e * dt), w = (1.0 - pass) / e * T;
        second += w * (r * phaseR(c) + m * phaseM(c, 0.8)) * sunLight(p, sun);
        again += w * (r + m);
        T *= pass;
      }
      if (g.x > 0.0) {                                                   // 海に当たった光は、約6％が跳ね返る
        vec3 q = p0 + d * len;
        second += T * 0.06 / PI * max(0.0, dot(normalize(q), sun)) * sunLight(q * 1.00001, sun);
      }
    }
    o = vec4(second / 64.0 / (1.0 - again / 64.0), 1.0);                  // 3回目以降の散乱は、等比数列の和でまとめる
  }`;

// 雲の無い空：視線に沿って、こちらへ散ってきた光を足し合わせる
const CLEAR_SKY = /* glsl */ `
  in vec2 vUv; out vec4 o;
  void main() {
    vec3 d = skyDir(vUv), p0 = vec3(0.0, R_GROUND + 0.02, 0.0), T = vec3(1.0), L = vec3(0.0);
    float len = hitSphere(p0, d, R_TOP).y, c = dot(d, uSun), prev = 0.0;
    for (int i = 0; i < 40; i++) {
      float f = (float(i) + 1.0) / 40.0, t = len * f * f, dt = t - prev;   // 空気の濃い手前を、細かく刻む
      vec3 p = p0 + d * (prev + dt * 0.5), r, e; float m, rad = length(p);
      prev = t;
      medium(rad - R_GROUND, r, m, e);
      vec3 pass = exp(-e * dt), w = (1.0 - pass) / e * T;
      vec3 multi = textureLod(tMulti, lutUv(dot(p, uSun) / rad, rad - R_GROUND), 0.0).rgb;
      vec3 once = (r * phaseR(c) + m * phaseM(c, 0.8)) * sunLight(p, uSun);   // 太陽の光が、ここで1回だけ散ってこちらへ向かう分
      vec3 often = (r + m) * multi;                                  // 何度も散ってからここへ来て、こちらへ向かう分
      L += w * (once + often);
      T *= pass;
    }
    o = vec4(L, 1.0);
  }`;

export const HASH_GLSL = /* glsl */ `
  // 整数の演算だけで作る乱数。sinを使う書き方と違い、どのGPUでも同じ模様になる
  uvec3 pcg3(uvec3 v) {
    v = v * 1664525u + 1013904223u;
    v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
    v ^= v >> 16u;
    v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
    return v;
  }
  vec3 hash3(ivec3 p) { return vec3(pcg3(uvec3(p + 4096)) & 0xffffffu) / 16777215.0; }
`;

// 一辺64の立方体の画像に、2種類のノイズを焼いておく（上下左右と奥行きの端がつながる）
const NOISE_SIZE = 64;
const NOISE = /* glsl */ `
  uniform float uZ; in vec2 vUv; out vec4 o;
  // なめらかに濃淡が変わるノイズ
  float perlin(vec3 p, int n) {
    ivec3 i = ivec3(floor(p)); vec3 f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); float c[8];
    for (int k = 0; k < 8; k++) {
      ivec3 b = ivec3(k & 1, (k >> 1) & 1, k >> 2);
      c[k] = dot(hash3((i + b) % n) * 2.0 - 1.0, f - vec3(b));
    }
    return mix(mix(mix(c[0], c[1], u.x), mix(c[2], c[3], u.x), u.y), mix(mix(c[4], c[5], u.x), mix(c[6], c[7], u.x), u.y), u.z);
  }
  // 粒が寄り集まったような、もこもこしたノイズ（いちばん近い点までの距離）
  float worley(vec3 p, int n) {
    ivec3 i = ivec3(floor(p)); vec3 f = fract(p); float d = 1.0;
    for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      ivec3 b = ivec3(x, y, z); vec3 r = vec3(b) + hash3((i + b + n) % n) - f;
      d = min(d, dot(r, r));
    }
    return 1.0 - sqrt(d);
  }
  void main() {
    vec3 p = vec3(vUv, uZ); float soft = 0.0, a = 0.5; int n = 4;
    for (int i = 0; i < 4; i++) { soft += a * perlin(p * float(n), n); n *= 2; a *= 0.5; }
    soft = clamp(soft * 0.9 + 0.5, 0.0, 1.0);
    float w1 = worley(p * 4.0, 4), w2 = worley(p * 8.0, 8), w3 = worley(p * 16.0, 16), puffy = w1 * 0.625 + w2 * 0.25 + w3 * 0.125;
    // r：雲の大きな形、g：もこもこ、b：縁を削る細かい形、a：晴れ間の分布
    o = vec4(clamp((soft - (1.0 - puffy)) / puffy * 0.55 + soft * 0.45, 0.0, 1.0), puffy, w2 * 0.625 + w3 * 0.375, soft);
  }`;

export const CLOUD_GLSL = /* glsl */ `
  uniform sampler3D tNoise; uniform float uCover, uTime;
  const float C_LOW = 1.2, C_HIGH = 3.4;                                 // 雲の底と、いちばん高い頂の高さ（km）。形が見やすいよう、海の上の雲としては高めに置く
  float remap(float v, float a, float b) { return clamp((v - a) / (b - a), 0.0, 1.0); }
  // 位置p（km）と、層の中の高さy（0〜1）から、雲の濃さを返す。detailが0なら、縁を削らない粗い形
  float cloudDensity(vec3 p, float y, float detail) {
    p.xz -= uTime * 0.012 * vec2(0.88, 0.48);                            // 波と同じ向きの風で流れる
    float big = textureLod(tNoise, vec3(p.xz * 0.017, 0.37), 0.0).a;      // 雲の多い所と、晴れ間
    float full = smoothstep(0.7, 1.0, uCover);                           // 雲の量が7割を超えたら、晴れ間を閉じていく
    float cover = clamp(uCover * 1.35 - 0.18 + (big - 0.5) * 1.5 * (1.0 - full), 0.0, 1.0);
    float top = mix(0.22, 1.0, cover * cover);                           // 濃い所ほど、高く育つ
    float shape = smoothstep(0.0, 0.07, y) * (1.0 - smoothstep(top * 0.35, top, y));   // 底は平ら、上は丸い
    float n = textureLod(tNoise, p * vec3(0.105, 0.15, 0.105), 0.0).r;
    float d = remap(smoothstep(0.1 - 0.4 * full, 0.75, n) * shape, 1.0 - cover, 1.0 - cover + 0.62);
    if (d <= 0.0 || detail < 0.5) return clamp(d * 1.6, 0.0, 1.0);
    vec3 q = p + vec3(0.0, -uTime * 0.006, 0.0);
    float fine = textureLod(tNoise, q * 0.55, 0.0).b * 0.62 + textureLod(tNoise, q * 1.7, 0.0).b * 0.38;
    return clamp(remap(d, (1.0 - fine) * 0.72 * (1.0 - d * 0.7), 1.0) * 2.6, 0.0, 1.0);   // 縁を、もこもこした形に削る
  }
`;

// 空の半分（地平線から上）を、横長の1枚の画像に描く
const panorama = (light: boolean) => /* glsl */ `
  uniform sampler2D tSky; uniform float uJitter;
  in vec2 vUv; out vec4 o;
  const float SIGMA = 26.0;                                              // 雲が光をさえぎる強さ（1kmあたり）
  float heightIn(vec3 p) { return (length(p) - R_GROUND - C_LOW) / (C_HIGH - C_LOW); }
  float densityAt(vec3 p, float detail) {
    float y = heightIn(p);
    return y <= 0.0 || y >= 1.0 ? 0.0 : cloudDensity(vec3(p.x, p.y - R_GROUND, p.z), y, detail);
  }
  void main() {
    vec3 d = skyDir(vUv), sky = textureLod(tSky, vUv, 0.0).rgb, p0 = vec3(0.0, R_GROUND + 0.02, 0.0), L = vec3(0.0);
    float t0 = hitSphere(p0, d, R_GROUND + C_LOW).y, t1 = min(hitSphere(p0, d, R_GROUND + C_HIGH).y, t0 + 26.0);
    float T = 1.0, far = 0.0, weight = 0.0;                              // T：雲を通り抜けて残った光の割合
    if (t0 < 90.0 && uCover > 0.01) {
      // 刻みの始まりを画素ごとにずらし、段の模様をノイズに変える。ノイズは、前の絵と混ぜてならす
      float start = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + uJitter);
      float wide = (t1 - t0) / ${light ? "28.0" : "48.0"}, dt = wide, t = t0 + wide * start, mu = dot(d, uSun); int quiet = 0;
      vec3 sunC = sunLight(p0 + vec3(0.0, 2.0, 0.0), uSun);
      vec3 around = (textureLod(tSky, vec2(vUv.x, 0.85), 0.0).rgb + textureLod(tSky, vec2(vUv.x, 0.25), 0.0).rgb) * 0.125;
      for (int i = 0; i < ${light ? 72 : 128}; i++) {
        if (t >= t1 || T < 0.01) break;
        vec3 p = p0 + d * t; float den = densityAt(p, 1.0);
        if (den > 0.0 && dt == wide) { t -= wide * 0.75; dt = wide * 0.25; quiet = 0; continue; }   // 雲に当たったら少し戻り、細かく刻む
        if (den > 0.0) {
          quiet = 0;
          // 太陽の方へ、歩幅を広げながら進み、さえぎる雲の量を測る
          float depth = 0.0, ls = 0.05, lt = 0.0;
          for (int j = 0; j < 6; j++) {
            depth += densityAt(p + uSun * (lt + ls * 0.5), j < 2 ? 1.0 : 0.0) * ls;
            lt += ls; ls *= 1.75;
          }
          // 雲の中で何度も散る光を、弱い影の重ね合わせで近似する
          vec3 S = around * mix(0.7, 1.7, heightIn(p));
          float a = 1.0, b = PI, g = 1.0;
          for (int k = 0; k < 3; k++) {
            float phase = mix(phaseM(mu, 0.78 * g), phaseM(mu, -0.25 * g), 0.4);
            S += sunC * b * phase * exp(-depth * SIGMA * a);
            a *= 0.22; b *= 0.62; g *= 0.5;
          }
          float pass = exp(-den * SIGMA * dt), w = T * (1.0 - pass);     // ここを通り抜ける割合と、ここで散った光が届く割合
          L += w * S; far += t * w; weight += w;
          T *= pass;
        } else if (dt < wide && ++quiet > 5) dt = wide;                  // 雲を抜けたら、大きな刻みに戻す
        t += dt;
      }
      if (weight > 0.0) L = mix(sky * (1.0 - T), L, exp(-far / weight / 38.0));   // 遠い雲は、間の空気でかすむ
    }
    o = vec4(sky * T + L, T);
  }`;

/** 海面や物に届く太陽の色。表1と同じ計算を、JavaScriptで1方向だけ行う（係数は`medium`とそろえる） */
export function sunColorAt({ sun, haze }: Weather): THREE.Color {
  const mu = Math.sin(Math.max(-0.02, THREE.MathUtils.degToRad(sun)));
  const R = 6360.02, depth = [0, 0, 0];
  const dt = (-R * mu + Math.sqrt(R * R * (mu * mu - 1) + 6460 * 6460)) / 64;
  for (let i = 0; i < 64; i++) {
    const t = (i + 0.5) * dt, h = Math.max(0, Math.sqrt(R * R + t * t + 2 * R * t * mu) - 6360);
    const air = Math.exp(-h / 8), dust = 3.996e-3 * 1.11 * haze * Math.exp(-h / 1.2), ozone = Math.max(0, 1 - Math.abs(h - 25) / 15);
    [[5.802, 0.65], [13.558, 1.881], [33.1, 0.085]].forEach(([scatter, absorb], k) => {
      depth[k] += (scatter * 1e-3 * air + dust + absorb * 1e-3 * ozone) * dt;
    });
  }
  // 沈んでいくにつれて、地面に隠れる。0度の前後1度で、なめらかに消す
  const seen = THREE.MathUtils.smoothstep(sun, -1, 0.6);
  return new THREE.Color(...depth.map((d) => Math.exp(-d) * SUN_POWER * seen));
}

// 太陽の高さ（度）と、そのときの空の平均の明るさ。空の画像を描いて測った値
const BRIGHTNESS = [[-6, 0.0009], [-4, 0.0066], [-2, 0.027], [0, 0.099], [2, 0.2], [4, 0.3], [8, 0.44], [15, 0.57], [40, 0.67]] as const;
/** カメラの露出にあたる倍率。暗い空ほど明るく撮り、目が慣れた後の見え方に近づける */
export function exposureFor(sun: number) {
  const height = THREE.MathUtils.clamp(sun, BRIGHTNESS[0][0], BRIGHTNESS[BRIGHTNESS.length - 1][0]);
  const next = Math.max(1, BRIGHTNESS.findIndex(([at]) => at >= height));
  const [a, from] = BRIGHTNESS[next - 1], [b, to] = BRIGHTNESS[next];
  const sky = from * (to / from) ** ((height - a) / (b - a));   // 表の間は、同じ比で増えるとみなして埋める
  return (0.3 / sky) ** 0.8;
}

export type Sky = ReturnType<typeof createSky>;

/** 空の画像を作る。lightがtrueなら、計算の量を減らす（スマートフォン・GPUの無い環境） */
export function createSky(gl: THREE.WebGLRenderer, light: boolean) {
  const width = light ? 1024 : 3072, height = width / 4, columns = 8, rows = light ? 2 : 4;   // 列×行に分けて、少しずつ描く
  const uniforms = {
    uHaze: { value: 1 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uCover: { value: 0.5 }, uTime: { value: 0 }, uJitter: { value: 0 },
    uSunPower: { value: SUN_POWER }, uSunColor: { value: new THREE.Color() },
    tTrans: { value: null }, tMulti: { value: null }, tSky: { value: null }, tNoise: { value: null }, tPano: { value: null },
  } satisfies Uniforms as Uniforms;

  const targets = {
    transmittance: hdrTarget(256, 64),
    multiple: hdrTarget(32, 32),
    clear: hdrTarget(256, 128, { wrapS: THREE.RepeatWrapping }),
    panorama: hdrTarget(width, height, { wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true }),
  };
  const noise = new THREE.WebGL3DRenderTarget(NOISE_SIZE, NOISE_SIZE, NOISE_SIZE, { depthBuffer: false });
  Object.assign(noise.texture, {
    minFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping,
  });
  const passes = {
    transmittance: makePass(AIR_GLSL + TRANSMITTANCE, uniforms),
    multiple: makePass(AIR_GLSL + SUNLIGHT_GLSL + MULTIPLE, uniforms),
    clear: makePass(AIR_GLSL + SUNLIGHT_GLSL + CLEAR_SKY, uniforms),
    noise: makePass(HASH_GLSL + NOISE, { uZ: { value: 0 } }),
    // 新しい絵を、前の絵に少しずつ混ぜる（blendAlphaが混ぜる割合）
    panorama: makePass(AIR_GLSL + SUNLIGHT_GLSL + CLOUD_GLSL + panorama(light), uniforms, {
      transparent: true, blending: THREE.CustomBlending, blendAlpha: 1,
      blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor,
      blendSrcAlpha: THREE.ConstantAlphaFactor, blendDstAlpha: THREE.OneMinusConstantAlphaFactor,
    }),
  };

  let current = "", tables = "", tile = 0;
  // 読みながら書くことはできないので、描いている間は、その画像を渡さないでおく
  function drawInto(name: keyof typeof targets, slot: string) {
    uniforms[slot].value = null;
    drawPass(gl, passes[name], targets[name]);
    uniforms[slot].value = targets[name].texture;
  }
  function drawTile(index: number, amount: number) {
    const w = width / columns, h = height / rows, { panorama: target } = targets;
    passes.panorama.blendAlpha = amount;
    target.scissorTest = true;
    target.scissor.set((index % columns) * w, Math.floor(index / columns) * h, w, h);
    target.texture.generateMipmaps = amount < 1 || index === columns * rows - 1;   // 縮小した画像は、最後に1回だけ作る
    drawPass(gl, passes.panorama, target);
  }

  return {
    uniforms,
    /** 空の画像の横幅（画素） */
    width,
    /** 天気が変わったら全部を描き直し、変わらなければ、雲の動いた分を1区画ずつ描き足す。描き直したらtrueを返す */
    update(weather: Weather, time: number): boolean {
      const { sun, azimuth, cover, haze } = weather, key = [sun, azimuth, cover, haze].join();
      uniforms.uTime.value = time;
      if (key === current) {
        uniforms.uJitter.value = (uniforms.uJitter.value + 0.61803399) % 1;
        drawTile(tile, 0.35);
        tile = (tile + 1) % (columns * rows);
        return false;
      }
      const up = THREE.MathUtils.degToRad(sun), around = THREE.MathUtils.degToRad(azimuth);
      uniforms.uSun.value.set(Math.cos(up) * Math.cos(around), Math.sin(up), Math.cos(up) * Math.sin(around));
      const exposure = exposureFor(sun);                 // 露出を先に掛けておき、後の計算を、画面に出す明るさの範囲で行う
      uniforms.uSunPower.value = SUN_POWER * exposure;
      uniforms.uSunColor.value.copy(sunColorAt(weather)).multiplyScalar(exposure);
      uniforms.uCover.value = cover;
      uniforms.uHaze.value = haze;
      if (!current) {
        for (let z = 0; z < NOISE_SIZE; z++) {
          passes.noise.uniforms.uZ.value = (z + 0.5) / NOISE_SIZE;
          drawPass(gl, passes.noise, noise, z);
        }
        uniforms.tNoise.value = noise.texture;
      }
      if (tables !== String(haze)) {
        drawInto("transmittance", "tTrans");
        drawInto("multiple", "tMulti");
        tables = String(haze);
      }
      drawInto("clear", "tSky");
      uniforms.tPano.value = null;
      for (let i = 0; i < columns * rows; i++) drawTile(i, 1);
      uniforms.tPano.value = targets.panorama.texture;
      current = key;
      return true;
    },
    /** GPUに置いた画像とシェーダーを捨てる。もう一度updateを呼ぶと、最初から作り直す */
    dispose() {
      current = tables = "";
      [...Object.values(targets), noise, ...Object.values(passes)].forEach((item) => item.dispose());
    },
  };
}

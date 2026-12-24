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
  /** 雲の地図の、どこを頭の上に置くか（東・南、km）。画面に入る雲の並びが変わる */
  overhead?: readonly [number, number];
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

// pcg3は、Mark JarzynskiとMarc Olanoの公開コードpcg3dを写した物（Copyright 2020、MIT License。全文はthreejs/LICENSE-pcg3d.txt）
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

// 雲の地図：一辺48kmの空に、大・中・小の積雲を並べる。1つの雲は、高さの違う楕円形のふくらみを6つ集めたもの。
// 1画素に入れる4つの数は、雲の底から0・0.4・0.8・1.3kmの高さで横に切ったときの、外形までの距離（km。中が正）
const CLOUD_MAP = /* glsl */ `
  #define PI 3.14159265
  uniform sampler3D tNoise; in vec2 vUv; out vec4 o;
  void main() {
    const vec4 CUT = vec4(0.0, 0.4, 0.8, 1.3);
    vec2 at = vUv + (textureLod(tNoise, vec3(vUv * 7.0, 0.5), 0.0).ag - 0.5) * 0.006;   // 少しゆがめて、楕円に見えないようにする
    o = vec4(-1.2);
    for (int s = 0; s < 3; s++) {
      int n = s == 0 ? 7 : s == 1 ? 16 : 33; float size = 48.0 / float(n);               // 1つの升の大きさ（km）
      vec2 g = at * float(n), f = fract(g); ivec2 i = ivec2(floor(g));
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        ivec2 c = (i + ivec2(x, y) + n) % n; vec3 h = hash3(ivec3(c, 40 + s)), k = hash3(ivec3(c, 90 + s));
        float crowd = textureLod(tNoise, vec3((vec2(c) + 0.5) / float(n), 0.37), 0.0).a; // 雲の集まる所と、晴れ間
        if (h.z > clamp((crowd - 0.5) * 3.0 + 0.5, 0.0, 1.0) * 1.1) continue;
        vec2 from = (f - vec2(x, y) - 0.3 - 0.4 * h.xy) * size, axis = vec2(cos(k.y * PI), sin(k.y * PI));
        float reach = size * mix(0.15, 0.34, k.x * k.x);
        for (int j = 0; j < 6; j++) {
          vec3 b = hash3(ivec3(c + 64 * j, 200 + s)); float t = (float(j) + 0.5) / 3.0 - 1.0 + (b.x - 0.5) * 0.5;
          vec2 q = from - axis * t * reach * 0.8 - vec2(-axis.y, axis.x) * (b.y - 0.5) * reach * 0.9;
          float r = reach * mix(0.3, 0.66, b.z) * (1.0 - 0.42 * abs(t)), tall = r * mix(0.7, 1.35, fract(b.z * 7.31 + b.x * 3.7));
          o = max(o, (1.0 - sqrt(dot(q, q) / (r * r) + CUT * CUT / (tall * tall))) * min(r, tall));
        }
      }
    }
  }`;

export const CLOUD_GLSL = /* glsl */ `
  uniform sampler3D tNoise; uniform sampler2D tClouds; uniform float uCover, uTime; uniform vec2 uCloudAt;
  const float C_LOW = 1.2, C_HIGH = 3.4;                                 // 雲の底と、いちばん高い頂の高さ（km）。形が見やすいよう、海の上の雲としては高めに置く
  const float RELIEF = 0.3;                                              // ノイズで表面が出入りする幅（km）
  // 地図のuCloudAt（km）を頭の上に置き、波と同じ向きの風で流す
  vec3 drifted(vec3 p) { return p + vec3(uCloudAt.x, 0.0, uCloudAt.y) - uTime * 0.012 * vec3(0.88, 0.0, 0.48); }
  // なめらかな外形までの、およその距離（km。中が正）。hは、雲の底からの高さ（km）
  float cloudHull(vec3 p, float h) {
    vec4 w = textureLod(tClouds, drifted(p).xz / 48.0, 0.0);
    float d = h < 0.4 ? mix(w.x, w.y, max(h, 0.0) / 0.4) : h < 0.8 ? mix(w.y, w.z, (h - 0.4) / 0.4) : w.z + (w.w - w.z) * (h - 0.8) / 0.5;
    // 雲の量に合わせて、1つずつを太らせたり、やせさせたりする。真上から見て空を覆う割合は、量が7割以上ならほぼ同じで、
    // 少ないときは量より小さい（量が3割で約1割、5割で約4割）。ふくらみの間から見える空が、広く残る
    // 8乗の項は、量が8割を超えたときに、すき間を厚さ500mほどの層で埋める分
    return d + 1.2 * uCover - 0.36 + 0.56 * pow(uCover, 8.0) * (1.0 - h * 0.9) - 0.5 * pow(1.0 - uCover, 10.0);
  }
  // 雲の濃さ（0〜1）。カリフラワーのような丸いふくらみで、外形を出し入れする。detailが0なら、細かいふくらみを省く
  float cloudDensity(vec3 p, float h, float hull, float detail) {
    if (h <= -0.03 || hull < -RELIEF) return 0.0;
    vec3 q = drifted(p) * vec3(1.0, 1.15, 1.0) - vec3(0.0, uTime * 0.003, 0.0);
    float lump = textureLod(tNoise, q / 2.3, 0.0).g - 0.52, base = h + lump * mix(0.06, 0.4, pow(uCover, 8.0));   // 空一面の雲は、底も大きく波打つ
    float surface = hull + lump * 0.42 + (textureLod(tNoise, q / 0.85 + 0.37, 0.0).g - 0.46) * 0.24;
    if (surface < -0.122) return 0.0;                                    // 細かいふくらみを足しても、表面に届かない
    if (detail > 0.0 && (surface < 0.15 || base < 0.08)) {
      float fine = (textureLod(tNoise, q / 1.25, 0.0).b - 0.45) * detail;
      surface += fine * 0.17 + (textureLod(tNoise, q / 0.35 + 0.4, 0.0).b - 0.45) * 0.05 * detail;
      base += fine * 0.05;
    }
    return clamp(surface / 0.05, 0.0, 1.0) * smoothstep(0.0, 0.05, base);
  }
  // 場所p（m）に、雲を抜けて届く日差しの割合。太陽の向きへたどって、雲の底から300m上を横切る所で調べる
  float cloudShade(vec3 p, vec3 sun) {
    vec3 at = p * 1e-3 + sun * ((C_LOW + 0.3 - p.y * 1e-3) / max(sun.y, 0.08));
    return mix(1.0, 0.12, smoothstep(-0.12, 0.2, cloudHull(at, 0.3)) * smoothstep(0.0, 0.05, uCover));   // 雲の量が0なら、影も付けない
  }
`;

// 空の半分（地平線から上）を、横長の1枚の画像に描く
const panorama = (light: boolean) => /* glsl */ `
  uniform sampler2D tSky; uniform float uJitter;
  in vec2 vUv; out vec4 o;
  const float SIGMA = 62.0;                                              // 雲が光をさえぎる強さ（1kmあたり）
  float heightOf(vec3 p) { return length(p) - R_GROUND - C_LOW; }
  float densityAt(vec3 p, float detail) { float h = heightOf(p); return cloudDensity(p, h, cloudHull(p, h), detail); }
  // 高さ8.5kmの薄い巻雲。風に引き伸ばされた、氷の粒の筋
  float cirrusAt(vec3 p0, vec3 d) {
    vec2 c = drifted(p0 + d * hitSphere(p0, d, R_GROUND + 8.5).y).xz, q = vec2(dot(c, vec2(0.42, -0.9075)), dot(c, vec2(0.9075, 0.42)));
    q += (textureLod(tNoise, vec3(q / 95.0, 0.2), 0.0).ag - 0.5) * vec2(16.0, 9.0);
    float strand = textureLod(tNoise, vec3(q / vec2(110.0, 24.0), 0.5), 0.0).a * 0.6 + textureLod(tNoise, vec3(q / vec2(38.0, 9.5), 0.8), 0.0).a * 0.4;
    float where = textureLod(tNoise, vec3(q / 170.0, 0.65), 0.0).a;
    return 0.6 * smoothstep(0.5, 0.86, strand + (where - 0.5) * 0.9) * smoothstep(0.015, 0.14, d.y) * smoothstep(0.0, 0.2, uCover);
  }
  void main() {
    vec3 d = skyDir(vUv), sky = textureLod(tSky, vUv, 0.0).rgb, p0 = vec3(0.0, R_GROUND + 0.02, 0.0), L = vec3(0.0);
    float t0 = hitSphere(p0, d, R_GROUND + C_LOW - 0.03).y, t1 = min(hitSphere(p0, d, R_GROUND + C_HIGH).y, t0 + 45.0);
    float mu = dot(d, uSun), thin = cirrusAt(p0, d);
    vec3 high = textureLod(tSky, vec2(vUv.x, 0.9), 0.0).rgb;               // 頭の上の空の色
    vec3 behind = mix(sky, sunLight(p0 + vec3(0.0, 8.5, 0.0), uSun) * (0.55 * phaseR(mu) + 0.45 * phaseM(mu, 0.76) + 0.05) * 1.35 + high * 0.9, thin);   // 巻雲を重ねた空
    float T = 1.0, far = 0.0, weight = 0.0, seen = 1.0 - smoothstep(60.0, 95.0, t0);     // T：雲を通り抜けて残った光の割合
    // 空一面を雲が覆うと、その下の空気にも光が届きにくくなり、かすみは暗い灰色になる
    float full = pow(uCover, 6.0);
    vec3 mist = mix(sky, vec3(dot(sky, vec3(0.2126, 0.7152, 0.0722))) * vec3(0.32, 0.35, 0.38), full);
    if (seen > 0.0 && uCover > 0.01) {
      float last = 0.02;
      // 刻みの始まりを画素ごとにずらし、段の模様をノイズに変える。ノイズは、前の絵と混ぜてならす
      float t = t0 + 0.02 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + uJitter);
      vec3 sunC = sunLight(p0 + vec3(0.0, 2.0, 0.0), uSun);
      // こちらを向いた面を照らすのは、見ている向きと反対側の空と、頭の上の空
      vec3 around = mix(textureLod(tSky, vec2(vUv.x + 0.5, 0.55), 0.0).rgb, high, 0.55);
      bool inside = false; float light = 0.0;
      for (int i = 0; i < ${light ? 160 : 300}; i++) {
        if (t > t1 || T < 0.01) break;
        vec3 p = p0 + d * t; float h = heightOf(p), hull = cloudHull(p, h), small = ${light ? "0.018 + 0.0036" : "0.012 + 0.0021"} * t, fine = 1.0 - smoothstep(12.0, 45.0, t);
        // 雲から離れている間は、外形までの距離だけ一気に進む
        if (hull < -RELIEF) { inside = false; last = max(small * 2.0, (-hull - RELIEF) * 0.85 + 0.01 + 0.006 * t); t += last; continue; }
        float den = cloudDensity(p, h, hull, fine);
        if (den <= 0.0) { inside = false; last = small * 1.3; t += last; continue; }
        if (!inside) {                                                   // 表面を通り過ぎた分を、半分ずつ戻って詰める
          float outer = t - last, inner = t;
          for (int j = 0; j < 4; j++) { float m = 0.5 * (outer + inner); if (densityAt(p0 + d * m, fine) > 0.0) inner = m; else outer = m; }
          inside = true; t = inner + 0.002; continue;
        }
        if (T > 0.3) {                                                   // 残りの光が3割を切るほど奥では、手前で求めた明るさを使う
          // 太陽の方へ、歩幅を広げながら進み、さえぎる雲の量を測る。遠い所は、歩幅の分だけぼかした外形で済ませる
          float depth = 0.0, ls = 0.026, deep = 0.0;
          for (int j = 0; j < 7; j++) {
            vec3 q = p + uSun * ls; float up = heightOf(q); deep = cloudHull(q, up);
            depth += (j < 3 ? cloudDensity(q, up, deep, j < 2 ? fine : 0.0) : clamp(deep / ls + 0.5, 0.0, 1.0) * smoothstep(-ls, ls, up)) * ls * 0.62;
            ls *= 1.68;
          }
          depth += max(deep, 0.0);                                       // 最後の点がまだ雲の中なら、外へ出るまでの分を足す
          // 雲の中で何度も散る光を、弱い影の重ね合わせで近似する
          float a = 1.0, b = 1.0, g = 1.0; light = 0.0;
          for (int k = 0; k < 5; k++) {
            light += a * exp(-depth * SIGMA * b) * mix(phaseM(mu, 0.8 * g), phaseM(mu, -0.2 * g), 0.4);
            a *= 0.66; b *= 0.34; g *= 0.5;
          }
        }
        // 空の光は、上を向いた高い所ほど、くぼみの外ほど届く
        float open = mix(0.3, 1.0, smoothstep(-0.05, 0.9, h)) * mix(1.0, 0.42, smoothstep(-0.02, 0.2, hull));
        float dt = max(min(small, 0.0095 / max(den, 0.2)), 0.0011 * t), pass = exp(-den * SIGMA * dt), w = T * (1.0 - pass);
        // 空一面の雲では、日差しに青空の光も混ざってから下へ抜けるので、色が灰色に近づく
        L += w * ((sunC * 1.7 + high * 7.0 * full) * light + around * open * 1.1); far += t * w; weight += w;
        T *= pass;
        t += dt;
      }
      if (T < 0.012) T = 0.0;
      if (weight > 0.0) {                                                // 遠い雲は、間の空気でかすむ
        vec3 air = exp(-(vec3(5.802, 13.558, 33.1) * 0.9 + 2.2 * uHaze) * 1e-3 * far / weight);
        L = L * air + mist * (1.0 - air) * (1.0 - T);
      }
    }
    L = mix(mist * full, L, seen); T = mix(1.0 - full, T, seen);         // 雲を描かない遠くは、かすみの色でつなぐ
    o = vec4(behind * T + L, T * (1.0 - 0.8 * thin));
  }`;

/** 周りの4×4画素からなめらかに補間する。引き伸ばした空の画像の粗さを隠す */
export const SMOOTH_GLSL = /* glsl */ `
  vec4 smoothSample(sampler2D t, vec2 uv) {
    vec2 s = vec2(textureSize(t, 0)), p = uv * s - 0.5, f = fract(p); p -= f;
    vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3;
    vec2 g0 = w0 + w1, g1 = w2 + w3, a = (p - 0.5 + w1 / g0) / s, b = (p + 1.5 + w3 / g1) / s; a.y = max(a.y, 0.5 / s.y);
    return (textureLod(t, a, 0.0) * g0.x + textureLod(t, vec2(b.x, a.y), 0.0) * g1.x) * g0.y
      + (textureLod(t, vec2(a.x, b.y), 0.0) * g0.x + textureLod(t, b, 0.0) * g1.x) * g1.y;
  }
`;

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
  const width = light ? 1536 : 4096, height = width / 4, map = light ? 512 : 768;
  const columns = 8, rows = 8, tiles = columns * rows;               // 列×行に分けて、少しずつ描く
  const uniforms = {
    uHaze: { value: 1 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uCover: { value: 0.5 }, uTime: { value: 0 }, uJitter: { value: 0 },
    uCloudAt: { value: new THREE.Vector2() },
    uSunPower: { value: SUN_POWER }, uSunColor: { value: new THREE.Color() },
    tTrans: { value: null }, tMulti: { value: null }, tSky: { value: null }, tNoise: { value: null }, tClouds: { value: null }, tPano: { value: null },
  } satisfies Uniforms as Uniforms;

  const targets = {
    transmittance: hdrTarget(256, 64),
    multiple: hdrTarget(32, 32),
    clear: hdrTarget(256, 128, { wrapS: THREE.RepeatWrapping }),
    clouds: hdrTarget(map, map, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }),
    rough: hdrTarget(width / 4, height / 4, { wrapS: THREE.RepeatWrapping }),   // 縦横1/4の粗い絵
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
    clouds: makePass(HASH_GLSL + CLOUD_MAP, uniforms),
    grow: makePass(SMOOTH_GLSL + "uniform sampler2D tRough; in vec2 vUv; out vec4 o; void main() { o = smoothSample(tRough, vUv); }", { tRough: { value: targets.rough.texture } }),
    // 新しい絵を、前の絵に少しずつ混ぜる（blendAlphaが混ぜる割合）
    panorama: makePass(AIR_GLSL + SUNLIGHT_GLSL + CLOUD_GLSL + panorama(light), uniforms, {
      transparent: true, blending: THREE.CustomBlending, blendAlpha: 1,
      blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor,
      blendSrcAlpha: THREE.ConstantAlphaFactor, blendDstAlpha: THREE.OneMinusConstantAlphaFactor,
    }),
  };

  let current = "", tables = "", tile = 0;
  let sharp = -1;                                                     // 細かく描き直した区画の数。-1は、まだ1度も描いていないとき
  // 読みながら書くことはできないので、描いている間は、その画像を渡さないでおく
  function drawInto(name: "transmittance" | "multiple" | "clear" | "clouds", slot: string) {
    uniforms[slot].value = null;
    drawPass(gl, passes[name], targets[name]);
    uniforms[slot].value = targets[name].texture;
  }
  function drawTile(index: number, amount: number, last = true) {
    const w = width / columns, h = height / rows, { panorama: target } = targets;
    passes.panorama.blendAlpha = amount;
    target.scissorTest = true;
    target.scissor.set((index % columns) * w, Math.floor(index / columns) * h, w, h);
    target.texture.generateMipmaps = last;                            // 縮小した画像は、続けて描く分の最後に1回だけ作る
    drawPass(gl, passes.panorama, target);
  }

  return {
    uniforms,
    /** 空の画像の横幅（画素） */
    width,
    /**
     * 天気が変わったら粗い絵ですぐに置き換え、続くフレームで1区画ずつ細かくする。一巡した後は、雲の動いた分を混ぜていく。
     * 天気が変わったときと、細かい絵がそろったときにtrueを返す。空の画像から作る映り込みは、その2回で作り直す
     */
    update(weather: Weather, time: number): boolean {
      const { sun, azimuth, cover, haze, overhead = [0, 0] } = weather, key = [sun, azimuth, cover, haze, ...overhead].join();
      uniforms.uTime.value = time;
      if (key === current) {
        uniforms.uJitter.value = (uniforms.uJitter.value + 0.61803399) % 1;
        drawTile(tile, sharp < tiles ? 1 : 0.35);
        tile = (tile + 1) % tiles;
        sharp++;
        return sharp === tiles;
      }
      const up = THREE.MathUtils.degToRad(sun), around = THREE.MathUtils.degToRad(azimuth);
      uniforms.uSun.value.set(Math.cos(up) * Math.cos(around), Math.sin(up), Math.cos(up) * Math.sin(around));
      const exposure = exposureFor(sun);                 // 露出を先に掛けておき、後の計算を、画面に出す明るさの範囲で行う
      uniforms.uSunPower.value = SUN_POWER * exposure;
      uniforms.uSunColor.value.copy(sunColorAt(weather)).multiplyScalar(exposure);
      uniforms.uCover.value = cover;
      uniforms.uHaze.value = haze;
      uniforms.uCloudAt.value.set(...overhead);
      if (!current) {
        for (let z = 0; z < NOISE_SIZE; z++) {
          passes.noise.uniforms.uZ.value = (z + 0.5) / NOISE_SIZE;
          drawPass(gl, passes.noise, noise, z);
        }
        uniforms.tNoise.value = noise.texture;
        drawInto("clouds", "tClouds");
        uniforms.tPano.value = targets.panorama.texture;
      }
      if (tables !== String(haze)) {
        drawInto("transmittance", "tTrans");
        drawInto("multiple", "tMulti");
        tables = String(haze);
      }
      drawInto("clear", "tSky");
      if (sharp < 0) {                                                // 始めの1枚は、すべての区画を細かく描く
        for (let i = 0; i < tiles; i++) drawTile(i, 1, i === tiles - 1);
        sharp = tiles;
      } else {
        passes.panorama.blendAlpha = 1;
        drawPass(gl, passes.panorama, targets.rough);
        targets.panorama.scissorTest = false;
        targets.panorama.texture.generateMipmaps = true;
        drawPass(gl, passes.grow, targets.panorama);                  // 粗い絵を、なめらかに引き伸ばす
        sharp = 0;
      }
      current = key;
      return true;
    },
    /** GPUに置いた画像とシェーダーを捨てる。もう一度updateを呼ぶと、最初から作り直す */
    dispose() {
      current = tables = "";
      sharp = -1;
      [...Object.values(targets), noise, ...Object.values(passes)].forEach((item) => item.dispose());
    },
  };
}

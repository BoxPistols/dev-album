// 岩肌の画像：平らな面の組み合わせと細い割れ目から高さを作り、傾き・溝の深さ・高さに直して、1枚に入れておく
import * as THREE from "three";
import { drawPass, hdrTarget, makePass } from "./passes";
import { HASH_GLSL } from "./sky";

/** 画像1枚が覆う長さ（m） */
export const ROCK_TILE = 3.6;

// 高さ。左右と上下の端がつながるように、マス目の番号をnで割った余りで乱数を選ぶ
const HEIGHT = /* glsl */ `
  in vec2 vUv; out vec4 o;
  vec3 pick(ivec2 p, int n) { return hash3(ivec3((p % n + n) % n, n)); }
  // 三角形の角の乱数を、まっすぐ結ぶノイズ。平らな面と、とがった稜線ができる
  float facet(vec2 p, int n) {
    ivec2 i = ivec2(floor(p)); vec2 f = fract(p);
    float a = pick(i, n).x, c = pick(i + 1, n).x;
    return f.x > f.y ? a * (1.0 - f.x) + pick(i + ivec2(1, 0), n).x * (f.x - f.y) + c * f.y
      : a * (1.0 - f.y) + pick(i + ivec2(0, 1), n).x * (f.y - f.x) + c * f.x;
  }
  // 割れ目。かけらの中心を散らし、いちばん近い中心と、2番目に近い中心までの距離の差から求める
  float crack(vec2 p, int n, float wide) {
    ivec2 i = ivec2(floor(p)); vec2 f = fract(p); float near = 9.0, next = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      float d = length(vec2(x, y) + pick(i + ivec2(x, y), n).yz - f);
      if (d < near) { next = near; near = d; } else next = min(next, d);
    }
    return 1.0 - smoothstep(0.0, wide, next - near);
  }
  void main() {
    // 面を並べる向きを、段ごとに変える。係数が整数なので、端のつながりは保たれる
    vec2 p = vUv, a = vec2(2.0 * p.x + p.y, 2.0 * p.y - p.x), b = vec2(p.x - 2.0 * p.y, p.y + 2.0 * p.x), c = vec2(3.0 * p.x + p.y, 3.0 * p.y - p.x);
    float h = facet(p * 3.0, 3) * 0.34 + facet(a * 4.0, 4) * 0.22 + facet(b * 9.0, 9) * 0.10 + facet(c * 13.0, 13) * 0.05 + facet(a * 41.0, 41) * 0.022;
    vec2 bent = p + (vec2(facet(p * 5.0, 5), facet(p.yx * 5.0, 5)) - 0.5) * 0.09;
    float some = smoothstep(0.34, 0.6, facet(b * 3.0, 3));                                      // 割れ目は、ところどころで途切れる
    float deep = max(crack(bent * vec2(3.0, 4.0), 12, 0.035) * some * 0.8, crack(bent.yx * 9.0, 9, 0.04) * 0.28);
    o = vec4(h - deep * 0.085, deep, 0.0, 1.0);
  }`;

// 高さから、傾き（xとy）・溝の深さ・高さを求める
const RELIEF = /* glsl */ `
  uniform sampler2D tHeight; uniform float uTile; in vec2 vUv; out vec4 o;
  vec2 at(ivec2 p) { ivec2 n = textureSize(tHeight, 0); return texelFetch(tHeight, (p + n) % n, 0).rg; }
  void main() {
    ivec2 p = ivec2(gl_FragCoord.xy); float step = uTile / float(textureSize(tHeight, 0).x) * 2.0;
    vec2 slope = vec2(at(p + ivec2(1, 0)).r - at(p - ivec2(1, 0)).r, at(p + ivec2(0, 1)).r - at(p - ivec2(0, 1)).r) / step;
    float around = 0.0;                                       // まわりより低い所ほど、光が届きにくい
    for (int i = 0; i < 16; i++) around += at(p + ivec2(vec2(cos(float(i) * 2.4), sin(float(i) * 2.4)) * (3.0 + float(i) * 2.0))).r / 16.0;
    o = vec4(slope, clamp((around - at(p).r) * 9.0 + at(p).g * 0.5, 0.0, 1.0), at(p).r);
  }`;

/** 岩肌を入れる画像。中身は、paintRockで描く */
export const rockTarget = (size: number) => hdrTarget(size, size, {
  wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8,
});

/** 岩肌を、画像に描く */
export function paintRock(gl: THREE.WebGLRenderer, relief: THREE.WebGLRenderTarget) {
  const height = hdrTarget(relief.width, relief.height, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const passes = [makePass(HASH_GLSL + HEIGHT), makePass(RELIEF, { tHeight: { value: height.texture }, uTile: { value: ROCK_TILE } })];
  drawPass(gl, passes[0], height);
  drawPass(gl, passes[1], relief);
  [height, ...passes].forEach((item) => item.dispose());
}

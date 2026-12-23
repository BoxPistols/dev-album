// ---- 空：太陽の光が、大気の中で散らばる様子を計算する。長さの単位はkm、原点は地球の中心 ----
const AIR_GLSL = `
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
const SUNLIGHT_GLSL = `
  uniform sampler2D tTrans, tMulti; uniform vec3 uSun;
  // 点pに届く太陽の光。大気で失われた分を、表1から引く
  vec3 sunLight(vec3 p, vec3 sun) { float r = length(p); return textureLod(tTrans, lutUv(dot(p, sun) / r, r - R_GROUND), 0.0).rgb; }
`;
const airUniforms = {
  uHaze: { value: 1 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, tTrans: { value: null }, tMulti: { value: null },
  uAgain: { value: 1 },   // 2回目以降の散乱を足すか（0にすると、1回だけ散った光の空になる）
};

// 表1：その高度から太陽までの間に、光がどれだけ残るか
const transLut = hdrTarget(256, 64);
airUniforms.tTrans.value = transLut.texture;
const transPass = makePass(AIR_GLSL + `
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
  }`, airUniforms);

// 表2：何度も散ってから届く光。1回目の散乱だけでは空が暗く、日の入りのころは青みも足りなくなる
const multiLut = hdrTarget(32, 32);
const multiPass = makePass(AIR_GLSL + SUNLIGHT_GLSL + `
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
  }`, airUniforms);

// 雲の無い空：視線に沿って、こちらへ散ってきた光を足し合わせる
const skyView = hdrTarget(256, 128, { wrapS: THREE.RepeatWrapping });
const skyViewPass = makePass(AIR_GLSL + SUNLIGHT_GLSL + `
  uniform float uAgain; in vec2 vUv; out vec4 o;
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
      vec3 often = (r + m) * multi * uAgain;                                  // 何度も散ってからここへ来て、こちらへ向かう分
      L += w * (once + often);
      T *= pass;
    }
    o = vec4(L, 1.0);
  }`, airUniforms);

let tablesReady = false, skyDirty = true;
function setSun(elevation, azimuth) {
  const e = elevation * Math.PI / 180, a = azimuth * Math.PI / 180;
  airUniforms.uSun.value.set(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a));
  skyDirty = true;
}
function setHaze(value) { airUniforms.uHaze.value = value; tablesReady = false; skyDirty = true; }
function drawTables() {
  drawPass(transPass, transLut);
  airUniforms.tMulti.value = null;            // 描く先の画像を、同時に読まないようにする
  drawPass(multiPass, multiLut);
  airUniforms.tMulti.value = multiLut.texture;
  tablesReady = true;
}
// 海面や船に届く太陽の色（表1と同じ計算を、JavaScriptで1方向だけ行う。係数はmediumとそろえる）
function sunColorAt(elevation) {
  const mu = Math.sin(Math.max(-0.02, elevation * Math.PI / 180)), R = 6360.02, sum = [0, 0, 0];
  const len = -R * mu + Math.sqrt(R * R * (mu * mu - 1) + 6460 * 6460), dt = len / 64;
  for (let i = 0; i < 64; i++) {
    const t = (i + 0.5) * dt, h = Math.max(0, Math.sqrt(R * R + t * t + 2 * R * t * mu) - 6360);
    const air = Math.exp(-h / 8), haze = 3.996e-3 * 1.11 * airUniforms.uHaze.value * Math.exp(-h / 1.2), ozone = Math.max(0, 1 - Math.abs(h - 25) / 15);
    [[5.802, 0.650], [13.558, 1.881], [33.1, 0.085]].forEach(([r, z], k) => { sum[k] += (r * 1e-3 * air + haze + z * 1e-3 * ozone) * dt; });
  }
  return sum.map((depth) => Math.exp(-depth));
}

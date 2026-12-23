// ---- 雲：3Dのノイズを空気の層に置き、視線に沿って濃さと明るさを足す ----
const HASH_GLSL = `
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
const cloudNoise = new THREE.WebGL3DRenderTarget(NOISE_SIZE, NOISE_SIZE, NOISE_SIZE, { depthBuffer: false });
Object.assign(cloudNoise.texture, {
  format: THREE.RGBAFormat, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
  wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping,
});
const noisePass = makePass(HASH_GLSL + `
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
  }`, { uZ: { value: 0 } });
for (let z = 0; z < NOISE_SIZE; z++) {
  noisePass.uniforms.uZ.value = (z + 0.5) / NOISE_SIZE;
  drawPass(noisePass, cloudNoise, z);
}

const CLOUD_GLSL = `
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
const cloudUniforms = {
  ...airUniforms, tSky: { value: skyView.texture }, tNoise: { value: cloudNoise.texture },
  uCover: { value: 0.5 }, uTime: { value: 0 }, uJitter: { value: 0 },
};
// 空の半分（地平線から上）を、横長の1枚の画像に描いておく。背景にも、海の映り込みにも同じ画像を使う
const PANO_W = LIGHT ? 1024 : 3072, PANO_H = PANO_W / 4, COLS = 8, ROWS = LIGHT ? 2 : 4;   // 列×行に分けて、少しずつ描く
const pano = hdrTarget(PANO_W, PANO_H, { wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true });
const panoPass = makePass(AIR_GLSL + SUNLIGHT_GLSL + CLOUD_GLSL + `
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
      float wide = (t1 - t0) / ${LIGHT ? "28.0" : "48.0"}, dt = wide, t = t0 + wide * start, mu = dot(d, uSun); int quiet = 0;
      vec3 sunC = sunLight(p0 + vec3(0.0, 2.0, 0.0), uSun);
      vec3 around = (textureLod(tSky, vec2(vUv.x, 0.85), 0.0).rgb + textureLod(tSky, vec2(vUv.x, 0.25), 0.0).rgb) * 0.125;
      for (int i = 0; i < ${LIGHT ? 72 : 128}; i++) {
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
  }`, cloudUniforms, BLEND_IN);

let tile = 0;
function drawTile(index, amount) {
  panoPass.blendAlpha = amount;
  pano.scissor.set((index % COLS) * PANO_W / COLS, Math.floor(index / COLS) * PANO_H / ROWS, PANO_W / COLS, PANO_H / ROWS);
  pano.texture.generateMipmaps = amount < 1 || index === COLS * ROWS - 1;   // 縮小した画像は、最後に1回だけ作る
  drawPass(panoPass, pano);
}
// 雲はゆっくり動くので、空の画像を小さく分け、1フレームに1つずつ更新する。太陽や雲の量が変わったときだけ、全部を描き直す
function updateSky(t) {
  cloudUniforms.uTime.value = t;
  if (!tablesReady) drawTables();
  pano.scissorTest = true;
  if (skyDirty) {
    drawPass(skyViewPass, skyView);
    for (let i = 0; i < COLS * ROWS; i++) drawTile(i, 1);
    skyDirty = false;
    return;
  }
  cloudUniforms.uJitter.value = (cloudUniforms.uJitter.value + 0.61803399) % 1;
  drawTile(tile, 0.35);
  tile = (tile + 1) % (COLS * ROWS);
}

// 背景：空の画像を引き、雲に隠れていない分だけ太陽を描く
const SUN_POWER = 20;   // 計算の上での太陽の明るさ。海面・船・空のすべてで同じ値を使う
const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
  uniforms: { ...cloudUniforms, tPano: { value: pano.texture }, uInverse: { value: new THREE.Matrix4() }, uSunPower: { value: SUN_POWER } },
  vertexShader: `
    uniform mat4 uInverse; out vec3 vDir;
    void main() { vec4 p = uInverse * vec4(position.xy, 1.0, 1.0); vDir = p.xyz / p.w - cameraPosition; gl_Position = vec4(position.xy, 1.0, 1.0); }`,
  fragmentShader: 'precision highp sampler2D; precision highp sampler3D;' + AIR_GLSL + `
    uniform sampler2D tPano, tTrans; uniform sampler3D tNoise; uniform vec3 uSun; uniform float uSunPower, uTime; in vec3 vDir; out vec4 o;
    // 周りの4×4画素からなめらかに補間する。引き伸ばした空の画像の粗さを隠す
    vec4 smoothSample(sampler2D t, vec2 uv) {
      vec2 s = vec2(textureSize(t, 0)), p = uv * s - 0.5, f = fract(p); p -= f;
      vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3;
      vec2 g0 = w0 + w1, g1 = w2 + w3, a = (p - 0.5 + w1 / g0) / s, b = (p + 1.5 + w3 / g1) / s; a.y = max(a.y, 0.5 / s.y);
      return (textureLod(t, a, 0.0) * g0.x + textureLod(t, vec2(b.x, a.y), 0.0) * g1.x) * g0.y
        + (textureLod(t, vec2(a.x, b.y), 0.0) * g0.x + textureLod(t, b, 0.0) * g1.x) * g1.y;
    }
    // 水平線から下：空を映す凪の海。雲のノイズを傾きに使い、映り込みをさざ波で崩す
    vec2 ripple(vec2 p, float size, float speed) { return textureLod(tNoise, vec3(p / size, uTime * speed), 0.0).ga - 0.5; }
    vec3 calmSea(vec3 d, float pixel) {
      vec2 way = d.xz / -d.y, p = cameraPosition.xz + way * cameraPosition.y;   // 視線が海面に当たる所
      float foot = cameraPosition.y * pixel / (d.y * d.y);                      // 1画素が覆う海面の長さ（m）
      vec4 keep = exp(-foot * vec4(0.05, 0.3, 1.2, 5.0));                       // 画素より細かい波ほど、傾きとしては消す
      vec2 s = ripple(p, 90.0, 0.004) * 0.10 * keep.x + ripple(p.yx, 21.0, 0.02) * 0.24 * keep.y
        + ripple(p, 5.3, 0.05) * 0.20 * keep.z + ripple(p.yx, 1.3, 0.12) * 0.16 * keep.w;
      float rough = 0.0001 + dot(1.0 - keep, vec4(0.0001, 0.0004, 0.0005, 0.0004));   // 消した分は、傾きの「ばらつき」に回す
      vec3 n = normalize(vec3(-s.x, 1.0, -s.y)), r = reflect(d, n), sky = vec3(0.0), h = normalize(uSun - d);
      for (int i = 0; i < 7; i++) {                                             // ばらつきの分だけ、映り込みを縦に伸ばす
        vec3 q = vec3(r.x, abs(r.y + (float(i) - 3.0) * 1.1 * sqrt(rough)) + 0.004, r.z);
        sky += textureLod(tPano, skyUv(normalize(q)), 2.0).rgb / 7.0;
      }
      vec2 z = h.xz / h.y - n.xz / n.y;                                         // 太陽をちょうど映す面との、傾きの差
      float c = max(dot(h, -d), 0.0), glint = exp(-dot(z, z) / (2.0 * rough)) / (TAU * rough) * (0.02 + 0.98 * pow(1.0 - c, 5.0)) / (4.0 * pow(h.y, 4.0) * max(-d.y, 0.03));
      glint *= smoothstep(0.35, 1.0, textureLod(tPano, skyUv(uSun), 1.0).a);    // 太陽が雲に隠れたら、反射も消す
      vec3 deep = vec3(0.004, 0.022, 0.036) * textureLod(tPano, vec2(0.5, 0.55), 8.0).rgb;
      vec3 sea = mix(deep, sky, 0.02 + 0.98 * pow(1.0 - max(dot(n, -d), 0.0), 5.0)) + textureLod(tTrans, lutUv(uSun.y, 0.02), 0.0).rgb * glint;
      vec3 far = textureLod(tPano, vec2(skyUv(d).x, 0.012), 5.5).rgb;           // 遠くは、間の空気でかすむ
      return mix(far, sea, exp(-length(way) * cameraPosition.y * uHaze / 20000.0));
    }
    void main() {
      vec3 d = normalize(vDir); float pixel = length(fwidth(d));
      if (d.y < 0.0) { o = vec4(min(calmSea(d, pixel) * uSunPower, 2000.0), 1.0); return; }
      vec4 s = smoothSample(tPano, skyUv(d));
      float edge = 1.0 - smoothstep(0.0060, 0.0068, acos(clamp(dot(d, uSun), -1.0, 1.0)));
      vec3 disc = textureLod(tTrans, lutUv(uSun.y, 0.02), 0.0).rgb * edge * 900.0 * smoothstep(0.35, 1.0, s.a);
      o = vec4((s.rgb + disc) * uSunPower, 1.0);
    }`,
}));
backdrop.frustumCulled = false; backdrop.renderOrder = -10;
scene.add(backdrop);
// 視線の向きを画面の位置から逆算するための行列。カメラを動かした後に呼ぶ
function updateBackdrop() { backdrop.material.uniforms.uInverse.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); }

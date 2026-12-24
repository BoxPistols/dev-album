// ---- 雲：3Dのノイズを空気の層に置き、視線に沿って濃さと明るさを足す ----
// pcg3は、Mark JarzynskiとMarc Olanoの公開コードpcg3dを写した物（Copyright 2020、MIT License。全文はthreejs/LICENSE-pcg3d.txt）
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

// 雲の地図：一辺48kmの空に、大・中・小の積雲を並べる。1つの雲は、高さの違う楕円形のふくらみを6つ集めたもの。
// 1画素に入れる4つの数は、雲の底から0・0.4・0.8・1.3kmの高さで横に切ったときの、外形までの距離（km。中が正）
const cloudMap = hdrTarget(LIGHT ? 512 : 768, LIGHT ? 512 : 768, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
drawPass(makePass(HASH_GLSL + `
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
  }`, { tNoise: { value: cloudNoise.texture } }), cloudMap);

const CLOUD_GLSL = `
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
const cloudUniforms = {
  ...airUniforms, tSky: { value: skyView.texture }, tNoise: { value: cloudNoise.texture }, tClouds: { value: cloudMap.texture },
  uCover: { value: 0.5 }, uTime: { value: 0 }, uJitter: { value: 0 }, uCloudAt: { value: new THREE.Vector2(0, 0) },
};
// 空の半分（地平線から上）を、横長の1枚の画像に描いておく。背景にも、海の映り込みにも同じ画像を使う
const PANO_W = LIGHT ? 1536 : 4096, PANO_H = PANO_W / 4, COLS = 8, ROWS = 8;   // 列×行に分けて、少しずつ描く
const pano = hdrTarget(PANO_W, PANO_H, { wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true });
const panoPass = makePass(AIR_GLSL + SUNLIGHT_GLSL + CLOUD_GLSL + `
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
      for (int i = 0; i < ${LIGHT ? 160 : 300}; i++) {
        if (t > t1 || T < 0.01) break;
        vec3 p = p0 + d * t; float h = heightOf(p), hull = cloudHull(p, h), small = ${LIGHT ? '0.018 + 0.0036' : '0.012 + 0.0021'} * t, fine = 1.0 - smoothstep(12.0, 45.0, t);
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
  }`, cloudUniforms, BLEND_IN);

// 周りの4×4画素からなめらかに補間する。引き伸ばした空の画像の粗さを隠す
const SMOOTH_GLSL = `
  vec4 smoothSample(sampler2D t, vec2 uv) {
    vec2 s = vec2(textureSize(t, 0)), p = uv * s - 0.5, f = fract(p); p -= f;
    vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3;
    vec2 g0 = w0 + w1, g1 = w2 + w3, a = (p - 0.5 + w1 / g0) / s, b = (p + 1.5 + w3 / g1) / s; a.y = max(a.y, 0.5 / s.y);
    return (textureLod(t, a, 0.0) * g0.x + textureLod(t, vec2(b.x, a.y), 0.0) * g1.x) * g0.y
      + (textureLod(t, vec2(a.x, b.y), 0.0) * g0.x + textureLod(t, b, 0.0) * g1.x) * g1.y;
  }
`;
// 縦横1/4の粗い絵。太陽や雲の量を動かしている間は、これを引き伸ばして使う
const rough = hdrTarget(PANO_W / 4, PANO_H / 4, { wrapS: THREE.RepeatWrapping });
const growPass = makePass(SMOOTH_GLSL + 'uniform sampler2D tRough; in vec2 vUv; out vec4 o; void main() { o = smoothSample(tRough, vUv); }', { tRough: { value: rough.texture } });
const SKY_TILES = COLS * ROWS;
let tile = 0, sharp = -1;   // sharp：細かく描き直した区画の数。-1は、まだ1度も描いていないとき
function drawTile(index, amount, last = true) {
  panoPass.blendAlpha = amount;
  pano.scissorTest = true;
  pano.scissor.set((index % COLS) * PANO_W / COLS, Math.floor(index / COLS) * PANO_H / ROWS, PANO_W / COLS, PANO_H / ROWS);
  pano.texture.generateMipmaps = last;                                   // 縮小した画像は、続けて描く分の最後に1回だけ作る
  drawPass(panoPass, pano);
}
// 雲はゆっくり動くので、空の画像を小さく分け、1フレームに1つずつ更新する。
// 太陽や雲の量が変わったら、粗い絵ですぐに置き換え、続くフレームで1つずつ細かくしていく
function updateSky(t) {
  cloudUniforms.uTime.value = t;
  if (!tablesReady) drawTables();
  if (!skyDirty) {
    cloudUniforms.uJitter.value = (cloudUniforms.uJitter.value + 0.61803399) % 1;
    // 止めている間は、少ない枚数で描き終わるように、4つずつ進める
    for (let i = 0, count = paused ? 4 : 1; i < count; i++) {
      drawTile(tile, sharp < SKY_TILES ? 1 : 0.35, i === count - 1);
      tile = (tile + 1) % SKY_TILES; sharp++;
    }
    return;
  }
  skyDirty = false;
  drawPass(skyViewPass, skyView);
  if (sharp < 0) {                                                       // 始めの1枚は、すべての区画を細かく描く
    for (let i = 0; i < SKY_TILES; i++) drawTile(i, 1, i === SKY_TILES - 1);
    sharp = SKY_TILES;
    return;
  }
  panoPass.blendAlpha = 1;
  drawPass(panoPass, rough);
  pano.scissorTest = false; pano.texture.generateMipmaps = true;
  drawPass(growPass, pano);
  sharp = 0;
}

// 背景：空の画像を引き、雲に隠れていない分だけ太陽を描く
const SUN_POWER = 20;   // 計算の上での太陽の明るさ。海面・船・空のすべてで同じ値を使う
const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
  uniforms: { ...cloudUniforms, tPano: { value: pano.texture }, uInverse: { value: new THREE.Matrix4() }, uSunPower: { value: SUN_POWER } },
  vertexShader: `
    uniform mat4 uInverse; out vec3 vDir;
    void main() { vec4 p = uInverse * vec4(position.xy, 1.0, 1.0); vDir = p.xyz / p.w - cameraPosition; gl_Position = vec4(position.xy, 1.0, 1.0); }`,
  fragmentShader: 'precision highp sampler2D; precision highp sampler3D;' + AIR_GLSL + SMOOTH_GLSL + `
    uniform sampler2D tPano, tTrans; uniform sampler3D tNoise; uniform vec3 uSun; uniform float uSunPower, uTime; in vec3 vDir; out vec4 o;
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

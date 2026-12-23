// ---- 島：ノイズで山の形を作り、斜面に沿って溝を刻む。高さ・傾き・日当たりは画像に残して使い回す。単位はm ----
const LAND = 9000; // 画像1枚が覆う範囲の一辺
const LAND_SIZE = LIGHT ? 768 : 2048; // 画像の一辺の画素の数
const TREE = 11; // 木と木の間隔
const landUniforms = {
  uLand: { value: LAND },
  uPeak: { value: 1 }, // 山の高さ・溝の深さ・細かいノイズの強さ
  uGully: { value: 1 },
  uDetail: { value: 1 },
  uPaint: { value: 1 }, // 0にすると、色分けを外せる
  uAir: { value: 1 }, // 0にすると、影とかすみを外せる
  tLand: { value: null },
  tLight: { value: null },
};
const LAND_NOISE_GLSL = `
  vec2 hash2(ivec2 p) { return hash3(ivec3(p, 7)).xy; }
  // なめらかなノイズ（-1〜1くらい）。マス目の角に乱数の向きを置き、内積をなめらかに混ぜる
  float noise2(vec2 p) {
    ivec2 i = ivec2(floor(p));
    vec2 f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    float a = dot(hash2(i) * 2.0 - 1.0, f);
    float b = dot(hash2(i + ivec2(1, 0)) * 2.0 - 1.0, f - vec2(1.0, 0.0));
    float c = dot(hash2(i + ivec2(0, 1)) * 2.0 - 1.0, f - vec2(0.0, 1.0));
    float d = dot(hash2(i + 1) * 2.0 - 1.0, f - 1.0);
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y) * 1.4;
  }
`;
const ISLAND_GLSL = `
  const float SEA_AT = 118.0;   // 山を足し合わせた高さのうち、海面にする高さ
  // 山1つ。中心cで高さh、離れるほど低くなる。peakは頂がとがり、bumpは丸い
  float peak(vec2 p, vec2 c, float r, float h) { return h * exp(-length((p - c) / r) * 1.5); }
  float bump(vec2 p, vec2 c, float r, float h) {
    vec2 d = (p - c) / r;
    return h * exp(-dot(d, d));
  }
  // 海から突き出た岩。上が平らで、縁が切り立つ
  float stack(vec2 p, vec2 c, float r, float h) {
    vec2 d = p - c;
    float a = atan(d.y, d.x), ragged = 1.0 + 0.16 * sin(a * 3.0 + c.x) + 0.1 * sin(a * 7.0 + c.y);
    float w = length(d) / r * ragged;
    return h * (1.0 - smoothstep(0.55, 1.05, w)) * (1.0 - 0.35 * w) + 90.0 * exp(-w * w * 1.6);
  }
  float spine;   // 稜線の近さ（islandが書き込む）
  float island(vec2 p) {
    // 位置そのものをノイズでずらすと、丸い山の輪郭が、入り組んだ海岸線になる
    vec2 q = p + vec2(noise2(p / 1500.0), noise2(p / 1500.0 + 17.0)) * 520.0 * uDetail;
    q += vec2(noise2(q / 480.0 + 5.0), noise2(q / 480.0 + 31.0)) * 130.0 * uDetail;
    // 主な山2つと、丘2つ
    float h = peak(q, vec2(-500.0, 200.0), 1080.0, 1080.0);
    h += peak(q, vec2(800.0, -650.0), 820.0, 720.0);
    h += bump(q, vec2(-1300.0, 1000.0), 620.0, 330.0);
    h += bump(q, vec2(200.0, -100.0), 1000.0, 130.0);
    // 離れ小島と、海から突き出た岩
    h += peak(q, vec2(2750.0, 1350.0), 330.0, 520.0) + peak(q, vec2(-2850.0, -1450.0), 300.0, 470.0);
    h += stack(p, vec2(2500.0, -2035.0), 135.0, 330.0) + stack(p, vec2(2195.0, -1770.0), 120.0, 290.0);
    h += stack(p, vec2(1730.0, -2660.0), 100.0, 240.0) + stack(p, vec2(2790.0, -2330.0), 60.0, 190.0);
    // 浅瀬と、砂の小島
    float reef = 1.0 - smoothstep(0.45, 1.0, length((q - vec2(1850.0, 800.0)) / vec2(980.0, 720.0)));
    float sandbank = SEA_AT - 5.0 + noise2(q / 300.0) * 9.0 + noise2(q / 120.0 + 7.0) * 4.0;
    h = max(h, reef * sandbank);
    // ノイズの絶対値を裏返すと、0を通る所がとがった稜線になる
    float crest = 1.0 - abs(noise2(q / 760.0 + 3.0)) * 1.6;
    spine = smoothstep(0.62, 1.0, crest) * smoothstep(60.0, 330.0, h);
    float rough = crest * 150.0 - 60.0 + noise2(q / 390.0 + 9.0) * 45.0;
    h += rough * uDetail * smoothstep(20.0, 330.0, h);
    return h > SEA_AT ? (h - SEA_AT) * uPeak : h - SEA_AT;
  }
`;
const GULLY_GLSL = `
  // 斜面を横切る向き(side)に並ぶ、尾根と谷の縞。マス目ごとに縞の位置をずらし、角度のまま混ぜる。
  // 返す値は、高さ（尾根が1、谷が-1）と、その傾き
  vec3 stripes(vec2 p, vec2 side) {
    ivec2 i = ivec2(floor(p));
    vec2 f = fract(p), k = side * TAU, sum = vec2(0.0);
    float total = 0.0;
    for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) {
      vec2 d = f - vec2(x, y) - (hash2(i + ivec2(x, y)) - 0.5) * 0.8;
      float w = exp(-2.4 * dot(d, d)), a = dot(d, k);
      sum += w * vec2(cos(a), sin(a)); total += w;
    }
    float a = atan(sum.y, sum.x);                                 // 0が尾根、±πが谷
    float clear = smoothstep(0.0, 0.45, length(sum) / total);     // 縞どうしが打ち消し合う所は、平らにする
    float ridge = mix(cos(a), 1.0 - 2.0 * abs(a) / PI, 0.65);     // 波形を角ばらせて、尾根を鋭くする
    float slope = -mix(sin(a), sign(a) * 2.0 / PI, 0.65);
    return vec3(ridge, slope * k) * clear;
  }
`;
// 1枚目：高さと、谷か尾根か
const landRaw = hdrTarget(LAND_SIZE, LAND_SIZE, {
  type: FULL_FLOAT ? THREE.FloatType : THREE.HalfFloatType,
  minFilter: THREE.NearestFilter,
  magFilter: THREE.NearestFilter,
});
const landPass = makePass(
  AIR_GLSL + HASH_GLSL + LAND_NOISE_GLSL + 'uniform float uLand, uPeak, uGully, uDetail;' + ISLAND_GLSL + GULLY_GLSL + `
  in vec2 vUv; out vec4 o;
  void main() {
    vec2 p = (vUv - 0.5) * uLand;
    float h = island(p), ground = h, crest = spine, valley = 0.0;
    // その場所の傾き（上り方向）を、70m離れた4点から求める
    const vec2 E = vec2(70.0, 0.0);
    vec2 g = vec2(island(p + E.xy) - island(p - E.xy), island(p + E.yx) - island(p - E.yx)) / 140.0;
    // 溝は、傾きの向きに沿って流れ下る。大きな溝の斜面に、小さな溝を枝分かれさせる
    float size = 560.0, share = 0.5;
    for (int n = 0; n < 6; n++) {
      float steep = length(g);
      vec2 side = vec2(-g.y, g.x) / max(steep, 1e-3);
      vec3 s = stripes(p / size + float(n) * 3.7, side);
      // 急な斜面ほど深くし、尾根の近くは浅くして、とげが並ぶのを防ぐ
      float depth = size * 0.115 * smoothstep(0.03, 0.6, steep) * (1.0 - 0.62 * crest) * uGully;
      h += (s.x - 0.35) * depth;
      g += s.yz * depth / size;                                   // 刻んだ溝の分だけ、傾きも変わる
      valley += s.x * share * smoothstep(0.05, 0.4, steep);
      crest = max(crest * 0.75, smoothstep(0.3, 0.95, s.x) * smoothstep(0.05, 0.4, steep));
      size *= 0.48; share *= 0.62;
    }
    // 内陸の谷が、海面より低くならないようにする
    h = max(h, min(ground * (ground > 0.0 ? 0.5 : 3.0) - 6.0, 9.0));
    // 海面の近くを平らにして、砂浜と浅瀬を作る
    float shore = h / 34.0, flatter = 1.0 + 0.75 * (1.0 - abs(shore));
    if (abs(shore) < 1.0) h = 34.0 * sign(shore) * pow(abs(shore), flatter);
    o = vec4(max(h, -120.0), valley, 0.0, 1.0);
  }`,
  landUniforms,
);
// 2枚目：高さ・法線のxとz・谷か尾根か。なめらかに引けるよう、縮めた画像も作る
const landMap = hdrTarget(LAND_SIZE, LAND_SIZE, {
  minFilter: THREE.LinearMipmapLinearFilter,
  generateMipmaps: true,
  anisotropy: 8,
});
const landMapPass = makePass(
  `
  uniform sampler2D tRaw; uniform float uLand; out vec4 o;
  float at(ivec2 p) { return texelFetch(tRaw, clamp(p, ivec2(0), textureSize(tRaw, 0) - 1), 0).r; }
  void main() {
    ivec2 p = ivec2(gl_FragCoord.xy), X = ivec2(1, 0), Z = ivec2(0, 1);
    float wide = uLand / float(textureSize(tRaw, 0).x) * 2.0;     // 隣の画素どうしの間の長さ
    vec3 n = normalize(vec3(at(p - X) - at(p + X), wide, at(p - Z) - at(p + Z)));
    o = vec4(at(p), n.x, n.z, texelFetch(tRaw, p, 0).g);
  }`,
  { ...landUniforms, tRaw: { value: landRaw.texture } },
);
// 3枚目：太陽がどれだけ見えるか（山の影）と、空がどれだけ開けているか。太陽が動いたときだけ描き直す
const landLight = hdrTarget(LIGHT ? 384 : 1024, LIGHT ? 384 : 1024);
const landLightPass = makePass(
  `
  uniform sampler2D tLand; uniform vec3 uSun; uniform float uLand, uPeak; in vec2 vUv; out vec4 o;
  float at(vec2 uv, float lod) { return textureLod(tLand, uv, lod).r; }
  // 太陽の方へ進み、山に当たるかを調べる
  float sunSeen(float h) {
    float level = max(length(uSun.xz), 1e-3), climb = uSun.y / level, lit = 1.0, t = 12.0;
    vec2 way = uSun.xz / level;
    for (int i = 0; i < 56; i++) {
      float over = h + climb * t - at(vUv + way * t / uLand, 0.0);
      lit = min(lit, 0.5 + over / (t * 0.022 + 2.0));             // かすめたときは、半分だけ暗くする
      t = t * 1.09 + 4.0;
      if (lit < 0.0 || h + climb * t > 1100.0 * max(uPeak, 1.0)) break;
    }
    return clamp(lit, 0.0, 1.0);
  }
  // 8方向の、いちばん高い稜線までの角度から、空の光が届く割合を求める
  float skySeen(float h) {
    float open = 0.0;
    for (int k = 0; k < 8; k++) {
      float a = float(k) * 0.785398 + 0.3, high = 0.0, r = 14.0;
      vec2 d = vec2(cos(a), sin(a)) / uLand;
      for (int i = 0; i < 9; i++) { high = max(high, (at(vUv + d * r, float(i) * 0.35) - h) / r); r *= 1.7; }
      open += 1.0 / (1.0 + high * high);                          // 稜線の角度の余弦の2乗
    }
    return open / 8.0;
  }
  void main() {
    float h = max(at(vUv, 0.0), 0.0) + 2.0;
    o = vec4(sunSeen(h), skySeen(h), 0.0, 1.0);
  }`,
  { ...airUniforms, ...landUniforms },
);
// 読みながら書くことはできないので、描いている間は、画像を渡さないでおく
let landReady = false;
function buildLand() {
  landUniforms.tLand.value = null;
  drawPass(landPass, landRaw);
  drawPass(landMapPass, landMap);
  landUniforms.tLand.value = landMap.texture;
  landReady = true;
}
function lightLand() {
  landUniforms.tLight.value = null;
  drawPass(landLightPass, landLight);
  landUniforms.tLight.value = landLight.texture;
}

// ---- 地面の色：傾き・高さ・谷か尾根かで、岩・草・森・砂を塗り分ける ----
const LAND_GLSL = `
  uniform sampler2D tLand, tLight; uniform float uLand;
  vec4 landAt(vec2 p, float lod) { return textureLod(tLand, p / uLand + 0.5, lod); }
  vec2 lightAt(vec2 p) { return textureLod(tLight, p / uLand + 0.5, 0.0).rg; }
  bool overLand(vec2 p) { return max(abs(p.x), abs(p.y)) < uLand * 0.5; }
  vec3 landNormal(vec4 m) { return vec3(m.y, sqrt(max(1.0 - m.y * m.y - m.z * m.z, 0.02)), m.z); }
`;
const COVER_GLSL = `
  const float TREE_CELL = ${TREE.toFixed(1)};
  // 植生のむら
  float wildAt(vec2 p) { return textureLod(tNoise, vec3(p * 0.0021, 0.2), 0.0).a - 0.5; }
  // その場所が岩か（x）、森か（y）。mは高さ・法線のx・z・谷か尾根か
  vec2 coverAt(vec3 p, vec4 m, float wild, float jitter) {
    float steep = 1.0 - sqrt(max(1.0 - m.y * m.y - m.z * m.z, 0.0));
    float rock = smoothstep(0.30, 0.46, steep + wild * 0.16 + m.w * 0.05 + jitter);
    // 森は、水が集まる谷に寄せる。高い所と、波打ち際には生えない
    float wet = m.w * 0.55 + wild * 0.9 + (p.y - 420.0) / 1500.0;
    float wood = (1.0 - smoothstep(-0.22, 0.02, wet)) * (1.0 - rock) * smoothstep(6.0, 16.0, p.y);
    return vec2(rock, wood);
  }
  // 木を1本ずつ見分けられるように、マス目ごとに丸い樹冠を置く。返す値は、(傾きxz, 高さ0〜1, 木ごとの乱数)
  vec4 canopy(vec2 p, float size) {
    vec2 q = p / size, f = fract(q); ivec2 i = ivec2(floor(q));
    vec4 best = vec4(0.0, 0.0, 0.0, 0.5);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec3 r = hash3(ivec3(i + ivec2(x, y), 3));
      vec2 d = f - vec2(x, y) - r.xy * 0.9;
      float wide = 0.62 + 0.4 * r.z, h = 1.0 - dot(d, d) / (wide * wide);
      if (h > best.z) best = vec4(d / (wide * wide) * 2.0, h, r.z);
    }
    return best;
  }
  vec3 leafColor(float seed) { return mix(vec3(0.020, 0.044, 0.012), vec3(0.054, 0.090, 0.020), seed); }
`;
const LAND_LIGHT_GLSL = `
  uniform float uPaint, uAir;
  // 太陽の光（雲と山の影）と、空からの光（開けている所ほど明るい）を当てる。
  // baseは地形のおおまかな向き、gapはすき間の暗さ、thinは葉のように光が透ける割合
  vec3 litBy(vec3 albedo, vec3 p, vec3 v, vec3 n, vec3 base, float gap, float thin) {
    vec2 lit = mix(vec2(1.0), lightAt(p.xz), uAir);
    vec3 cloudAt = vec3(p.x, 0.0, p.z) * 1e-3 + uSun * ((1.7 - p.y * 1e-3) / max(uSun.y, 0.08));
    float clouds = mix(0.12, 1.0, exp(-cloudDensity(vec3(cloudAt.x, 1.7, cloudAt.z), 0.25, 0.0) * 14.0));
    vec3 up = normalize(vec3(n.x, max(n.y, 0.12), n.z));
    vec3 sky = textureLod(tPano, skyUv(up), 7.0).rgb * uSunPower;
    vec3 sun = uSunColor * clouds * lit.r;
    float face = max(dot(n, uSun), 0.0) * smoothstep(-0.05, 0.12, dot(base, uSun));
    float through = thin * 0.24 * pow(max(dot(-v, uSun), 0.0), 2.0);
    vec3 direct = sun * (face / PI * mix(1.0, gap, 0.7) + through / PI + 0.018 * lit.g);
    return albedo * (direct + sky * lit.g * gap);
  }
  // 遠くは、間の空気でかすむ。青い光ほど早く、空の色に置き換わる
  vec3 airBetween(vec3 c, vec3 v, float dist) {
    vec2 uv = skyUv(normalize(vec3(-v.x, 0.012, -v.z)));
    vec3 horizon = textureLod(tPano, vec2(uv.x, max(uv.y, 0.012)), 5.5).rgb * uSunPower;
    return mix(horizon, c, exp(-dist * uFog * uAir * vec3(0.72, 1.0, 1.5)));
  }
`;
const LAND_SHADE_GLSL = `
  // 岩肌。縦の割れ目を、大（約30m）・中（約10m）・小（約3m）の3段で重ね、横に地層を通す。bumpは凹凸の向き
  vec3 rockAt(vec3 p, vec4 fine, vec4 grain, float up, float near, out vec3 bump) {
    vec3 w = p + (fine.rga - 0.5) * vec3(12.0, 16.0, 12.0);       // 位置を少しゆがめて、模様がそろうのを防ぐ
    vec4 crack = textureLod(tNoise, vec3(w.x, w.y * 0.14, w.z) * 0.033, 0.0);
    vec4 split = textureLod(tNoise, vec3(p.x, p.y * 0.22, p.z) * 0.094, 0.0);
    vec4 chip = textureLod(tNoise, vec3(p.x, p.y * 0.6, p.z) * 0.31, 0.0);
    vec4 bed = textureLod(tNoise, vec3(w.xz * 0.004, w.y * 0.021), 0.0);
    float layer = textureLod(tNoise, vec3(p.y * 0.012, p.xz * 0.0006), 0.0).a;
    float worn = crack.a * 0.5 + split.a * 0.3 + bed.a * 0.2 + (chip.a - 0.5) * 0.5 * near;
    vec3 c = mix(vec3(0.075, 0.063, 0.054), vec3(0.165, 0.128, 0.098), layer * 0.5 + bed.a * 0.35 + split.b * 0.15);
    c *= 0.4 + 1.15 * smoothstep(0.18, 0.82, worn);               // 割れ目の奥ほど暗い
    // 波をかぶる所はぬれて黒く、上を向いた岩棚には草が生える
    c = mix(c, vec3(0.034, 0.036, 0.034), 1.0 - smoothstep(1.0, 5.0, p.y + (grain.g - 0.5) * 4.0));
    float ledge = smoothstep(0.62, 0.78, fine.a * 0.6 + bed.g * 0.4 + up * 0.3) * smoothstep(12.0, 40.0, p.y);
    c = mix(c, vec3(0.045, 0.062, 0.020), ledge);
    bump = vec3(crack.a - 0.5, (bed.a - 0.5) * 0.4, crack.r - 0.4) + (split.arg - 0.5) * vec3(0.9, 0.3, 0.9);
    bump += (chip.arg - 0.5) * 0.9 * near;
    return c;
  }
  vec3 landShade(vec3 p, vec3 v, float dist) {
    vec4 m = texture(tLand, p.xz / uLand + 0.5);
    vec3 base = normalize(landNormal(m));
    if (uPaint < 0.5) return litBy(vec3(0.30, 0.285, 0.26), p, v, base, base, 1.0, 0.0);   // 形だけを見る段階
    vec4 fine = textureLod(tNoise, p * 0.017, 0.0), grain = textureLod(tNoise, p * 0.11, 0.0);
    float wild = wildAt(p.xz);
    vec2 cover = coverAt(p, m, wild + (fine.g - 0.5) * 0.35, (fine.r - 0.5) * 0.14);

    // 岩・草・砂の色
    vec3 dents;
    vec3 stone = rockAt(p, fine, grain, base.y, exp(-dist / 700.0), dents);
    float dry = clamp(0.5 + wild * 1.5 + m.w * 0.35, 0.0, 1.0);
    vec3 grass = mix(vec3(0.060, 0.092, 0.022), vec3(0.135, 0.140, 0.045), dry) * (0.7 + 0.6 * grain.a);
    vec3 beach = mix(vec3(0.50, 0.42, 0.30), vec3(0.24, 0.19, 0.13), 1.0 - smoothstep(0.5, 1.6, p.y));
    beach *= 0.88 + 0.24 * grain.b;
    float low = 1.0 - smoothstep(3.0, 7.5, p.y + (fine.g - 0.5) * 5.0);
    float sand = low * (1.0 - smoothstep(0.10, 0.22, 1.0 - base.y));

    // 木。葉の茂みで輪郭を崩し、遠くて1本が画素より小さくなったら、平らにならす
    float seen = 1.0 - smoothstep(1400.0, 3600.0, dist);
    vec4 tree = canopy(p.xz + (grain.gb - 0.5) * 7.0 + (fine.bg - 0.5) * 6.0, TREE_CELL);
    vec3 leaf = leafColor(tree.w) * mix(1.0, 0.4 + 0.8 * tree.z, seen) * (0.55 + 0.9 * grain.b);
    float gap = mix(1.0, 0.3 + 0.7 * smoothstep(0.0, 0.7, tree.z), cover.y * seen);        // 木と木の間は暗い

    // 凹凸の分だけ、法線を傾ける
    vec3 round = vec3(tree.x, 0.0, tree.y) * 0.34 + (grain.gbr - 0.5) * 0.9 * exp(-dist / 900.0);
    vec3 n = normalize(base + round * cover.y * seen);
    vec3 bump = mix(vec3(fine.g, fine.b, grain.g) - 0.5, dents, cover.x);
    bump = (bump - base * dot(bump, base)) * mix(0.35, 1.7, cover.x) * (1.0 - cover.y);
    n = normalize(n + bump * exp(-dist / 3500.0));

    vec3 albedo = mix(mix(mix(grass, leaf, cover.y), stone, cover.x), beach, sand);
    return litBy(albedo, p, v, n, base, gap, cover.y);
  }
`;
const LAND_HEAD =
  'precision highp sampler2D; precision highp sampler3D;' + AIR_GLSL + HASH_GLSL + CLOUD_GLSL + LAND_GLSL +
  'uniform sampler2D tPano; uniform vec3 uSun, uSunColor; uniform float uSunPower, uFog;' + COVER_GLSL;

// ---- 地面の網：四角い区画に分け、遠い区画ほど粗い網を使う ----
const TILES = 18;
const TILE = LAND / TILES;
const LEVELS = LIGHT ? [48, 24, 12, 6] : [128, 64, 32, 16]; // 区画の一辺を、いくつに分けるか
// 粗さの違う区画の間にはすき間が空くので、区画の縁を下へ折り返して隠す
function tileShape(n) {
  const pos = [];
  const index = [];
  const wide = n + 3;
  const clamp = (v) => THREE.MathUtils.clamp(v, 0, n);
  for (let z = -1; z <= n + 1; z++) {
    for (let x = -1; x <= n + 1; x++) {
      const skirt = x !== clamp(x) || z !== clamp(z);
      pos.push((clamp(x) / n) * TILE, skirt ? -1 : 0, (clamp(z) / n) * TILE);
    }
  }
  for (let z = 0; z < wide - 1; z++) {
    for (let x = 0; x < wide - 1; x++) {
      const a = z * wide + x;
      index.push(a, a + wide, a + 1, a + 1, a + wide, a + wide + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.boundingSphere = new THREE.Sphere(V(TILE / 2, 350, TILE / 2), 800); // 高さはシェーダーが決めるので、範囲は手で渡す
  return g;
}
const tileShapes = LEVELS.map(tileShape);
const landMaterial = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  uniforms: { ...seaUniforms, ...landUniforms },
  vertexShader: 'precision highp sampler2D;' + LAND_GLSL + `
    out vec3 vW;
    void main() {
      vec4 w = modelMatrix * vec4(position, 1.0);
      w.y = landAt(w.xz, 0.0).r + position.y * 40.0;              // 高さは画像から読む
      vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: LAND_HEAD + LAND_LIGHT_GLSL + LAND_SHADE_GLSL + `
    in vec3 vW; out vec4 o;
    void main() {
      if (vW.y < -12.0) discard;                                  // 海の底は描かない
      vec3 toEye = cameraPosition - vW;
      float dist = length(toEye);
      vec3 v = toEye / dist;
      o = vec4(min(airBetween(landShade(vW, v, dist), v, dist), 2000.0), 1.0);
    }`,
});
const tiles = [];
for (let z = 0; z < TILES; z++) {
  for (let x = 0; x < TILES; x++) {
    const tile = new THREE.Mesh(tileShapes[LEVELS.length - 1], landMaterial);
    tile.position.set(x * TILE - LAND / 2, 0, z * TILE - LAND / 2);
    tile.renderOrder = -5;
    tiles.push(tile);
    scene.add(tile);
  }
}

// ---- 近くの木：カメラの周りのマス目に、1本ずつ立てる ----
// 位置と色は、地面に描く樹冠と同じ乱数で決める。遠ざかると縮んで、地面の模様に入れ替わる
const TREE_SIDE = LIGHT ? 44 : 84; // カメラの周りに並べる本数（一辺）
const trees = new THREE.InstancedBufferGeometry();
{
  const ball = new THREE.SphereGeometry(1, LIGHT ? 7 : 10, LIGHT ? 5 : 8);
  const p = ball.attributes.position;
  const n = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    // 球を、でこぼこの茂みの形にする
    n.fromBufferAttribute(p, i).normalize();
    const lump = 0.86 + 0.16 * Math.sin(n.x * 5.1 + 1.3) * Math.sin(n.y * 4.7 + 0.4) + 0.12 * Math.sin(n.z * 6.3 + n.x * 3.1);
    p.setXYZ(i, n.x * lump, n.y * lump, n.z * lump);
  }
  const cells = [];
  for (let i = 0; i < TREE_SIDE * TREE_SIDE; i++) {
    cells.push((i % TREE_SIDE) - TREE_SIDE / 2, Math.floor(i / TREE_SIDE) - TREE_SIDE / 2);
  }
  trees.setIndex(ball.index);
  trees.setAttribute('position', p);
  trees.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(cells), 2));
}
const treeMaterial = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  uniforms: { ...seaUniforms, ...landUniforms },
  vertexShader: LAND_HEAD + `
    in vec2 at; out vec3 vW, vN, vBase; out float vSeed, vUp;
    const float REACH = ${(TREE_SIDE * TREE * 0.5).toFixed(1)};   // 木を立てる範囲
    void main() {
      ivec2 cell = ivec2(floor(cameraPosition.xz / TREE_CELL)) + ivec2(at);
      vec3 r = hash3(ivec3(cell, 3));
      vec2 q = (vec2(cell) + r.xy * 0.9) * TREE_CELL;
      vec4 m = landAt(q, 0.0);
      // 森の所にだけ、範囲の端では縮めて立てる
      vec4 fine = textureLod(tNoise, vec3(q.x, m.r, q.y) * 0.017, 0.0);
      float wood = coverAt(vec3(q.x, m.r, q.y), m, wildAt(q) + (fine.g - 0.5) * 0.35, 0.0).y;
      float grow = smoothstep(0.45, 0.75, wood);
      grow *= 1.0 - smoothstep(REACH * 0.76, REACH, length(q - cameraPosition.xz));
      if (!overLand(q)) grow = 0.0;
      // 木ごとに向きを変え、大きさをそろえない
      float a = r.z * 40.0, wide = (0.62 + 0.4 * r.z) * TREE_CELL * 0.72;
      vec3 b = vec3(position.x * cos(a) - position.z * sin(a), position.y, position.x * sin(a) + position.z * cos(a));
      vN = normalize(b); vBase = landNormal(m); vSeed = r.z; vUp = b.y;
      vW = vec3(q.x, m.r + wide * 0.45, q.y) + b * vec3(wide, wide * (0.9 + 0.5 * r.x), wide) * grow;
      gl_Position = grow > 0.01 ? projectionMatrix * viewMatrix * vec4(vW, 1.0) : vec4(0.0, 0.0, 2.0, 1.0);
    }`,
  fragmentShader: LAND_HEAD + LAND_LIGHT_GLSL + `
    in vec3 vW, vN, vBase; in float vSeed, vUp; out vec4 o;
    void main() {
      vec3 toEye = cameraPosition - vW;
      float dist = length(toEye);
      vec3 v = toEye / dist, n = normalize(vN);
      vec4 leafy = textureLod(tNoise, vW * 0.13, 0.0), twig = textureLod(tNoise, vW * 0.42, 0.0);
      // 輪郭を、葉の茂みの形に欠けさせる
      if (dot(n, v) < (leafy.g * 0.6 + twig.g * 0.5 - 0.35) * 0.8) discard;
      n = normalize(n + (leafy.gbr - 0.5) * 1.5 + (twig.gbr - 0.5) * 1.2);
      // 下の方と、葉のすき間は暗い
      float bushy = smoothstep(0.25, 0.75, leafy.g * 0.55 + twig.g * 0.45);
      float inner = smoothstep(-0.7, 0.75, vUp) * (0.35 + 0.65 * bushy);
      vec3 c = litBy(leafColor(vSeed) * (0.7 + 0.7 * twig.b), vW, v, n, vBase, inner, 1.0);
      o = vec4(min(airBetween(c, v, dist), 2000.0), 1.0);
    }`,
});
const treeMesh = new THREE.Mesh(trees, treeMaterial);
treeMesh.frustumCulled = false;
treeMesh.renderOrder = -6;
scene.add(treeMesh);
function updateLand() {
  const eye = camera.position;
  treeMesh.visible = landUniforms.uPaint.value > 0.5 && eye.y < 1200; // 高い所からは、1本ずつは見えない
  for (const tile of tiles) {
    const far = Math.hypot(tile.position.x + TILE / 2 - eye.x, tile.position.z + TILE / 2 - eye.z);
    tile.geometry = tileShapes[far < 900 ? 0 : far < 1900 ? 1 : far < 3800 ? 2 : 3];
  }
}

// ---- 島の高さを、JavaScriptからも引けるように写し取る。地面との衝突や、カメラがもぐるのを防ぐのに使う ----
const GROUND = 384; // 写し取る画像の一辺
const ground = new Float32Array(GROUND * GROUND * 4);
function readGround() {
  // 読み戻せない端末では、海として扱う
  if (!FULL_FLOAT) {
    ground.fill(-100);
    return;
  }
  const copy = new THREE.WebGLRenderTarget(GROUND, GROUND, { type: THREE.FloatType, depthBuffer: false });
  const copyPass = makePass(
    'uniform sampler2D tMap; in vec2 vUv; out vec4 o; void main() { o = texture(tMap, vUv); }',
    { tMap: { value: landMap.texture } },
  );
  drawPass(copyPass, copy);
  renderer.readRenderTargetPixels(copy, 0, 0, GROUND, GROUND, ground);
  copy.dispose();
  copyPass.dispose();
}
// 周りの4点から、間の高さを求める
function groundAt(x, z) {
  const u = (x / LAND + 0.5) * GROUND - 0.5;
  const v = (z / LAND + 0.5) * GROUND - 0.5;
  const i = Math.floor(u);
  const j = Math.floor(v);
  if (i < 0 || j < 0 || i >= GROUND - 1 || j >= GROUND - 1) return -100;
  const at = (a, b) => ground[((j + b) * GROUND + i + a) * 4];
  return lerp(lerp(at(0, 0), at(1, 0), u - i), lerp(at(0, 1), at(1, 1), u - i), v - j);
}

// ---- 島が海面に足すもの：浅瀬の色・打ち寄せる泡・島の映り込み・山の影 ----
const SHORE_GLSL = LAND_GLSL + `
  float depthAt(vec2 p) { return overLand(p) ? max(-landAt(p, 0.0).r, 0.0) : 120.0; }
  float extraFoam(vec2 p) {
    if (!overLand(p)) return 0.0;
    float d = depthAt(p);
    float wall = smoothstep(-34.0, -2.0, landAt(p, 3.5).r) * smoothstep(3.0, 14.0, d);   // 切り立った岩の足もと
    if (d > 9.0 && wall <= 0.0) return 0.0;
    // 深さが同じ所に沿って並ぶ泡の線を、岸へ向けて動かす
    float n = textureLod(tNoise, vec3(p * 0.012, uTime * 0.02), 0.0).a;
    float beat = sin(d * 1.5 + uTime * 0.7 + n * 14.0);
    float edge = (1.0 - smoothstep(0.1, 2.4, d)) * (0.42 + 0.4 * smoothstep(0.1, 0.95, beat));
    float rolling = (1.0 - smoothstep(2.0, 6.0, d)) * smoothstep(0.72, 1.0, beat) * 0.5;
    return edge + rolling + wall * (0.35 + 0.5 * n);
  }
  // 浅い所は底の砂が透ける。水は赤い光から先に吸うので、深い所ほど青緑色に見える
  vec3 extraBody(vec3 p, vec3 body, vec3 light) {
    float d = depthAt(p.xz);
    if (d > 60.0) return body;
    float ripple = 0.75 + 0.5 * textureLod(tNoise, vec3(p.xz * 0.006, 0.6), 0.0).a;
    vec3 sand = vec3(0.46, 0.41, 0.31) * ripple, pass = exp(-d * vec3(0.62, 0.105, 0.075));
    return mix(body, sand * light * 0.75, pass);
  }
  // 反射した光線を、島の高さと比べながら進め、当たった所の色を返す
  vec4 extraReflection(vec3 p, vec3 r, float rough) {
    if (r.y > 0.75) return vec4(0.0);
    float t = 14.0;
    for (int i = 0; i < ${LIGHT ? 12 : 26}; i++) {
      vec3 q = p + r * t;
      if (!overLand(q.xz) || q.y > 900.0) break;
      vec4 m = landAt(q.xz, 1.5);
      if (m.r > q.y) {
        vec3 n = landNormal(m); vec2 lit = lightAt(q.xz);
        vec3 c = mix(vec3(0.045, 0.07, 0.022), vec3(0.12, 0.09, 0.065), smoothstep(0.3, 0.46, 1.0 - n.y));
        vec3 sky = textureLod(tPano, vec2(0.5, 0.55), 8.0).rgb * uSunPower;
        c *= uSunColor * lit.r * max(dot(n, uSun), 0.0) / PI + sky * lit.g;
        vec3 far = textureLod(tPano, vec2(skyUv(r).x, 0.05), 5.5).rgb * uSunPower;
        return vec4(mix(far, c, exp(-t * uFog)), 0.92);
      }
      t *= ${LIGHT ? '1.6' : '1.26'};
    }
    return vec4(0.0);
  }
  float extraShadow(vec3 p) { return overLand(p.xz) ? lightAt(p.xz).r : 1.0; }
  vec2 extraSlope(vec2 p) { return vec2(0.0); }
  bool extraHole(vec3 p) { return overLand(p.xz) && landAt(p.xz, 3.0).r > 60.0; }   // 島の中は、海を描かない
`;

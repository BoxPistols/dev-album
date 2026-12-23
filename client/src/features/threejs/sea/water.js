// ---- 海面：頂点を波で動かし、画素より細かい傾きのばらつきまで含めて光を計算する ----
// 泡の模様。r：泡の残りやすさ（大きなむらと、ちぎれた網の目）、g：細かい気泡、b：大きなむら
const FOAM_SIZE = LIGHT ? 512 : 1024;
const foamTexture = new THREE.WebGLRenderTarget(FOAM_SIZE, FOAM_SIZE, {
  depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
  minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8,
});
drawPass(makePass(HASH_GLSL + `
  in vec2 vUv; out vec4 o;
  // なめらかに濃淡が変わるノイズ（nマスで端がつながる）。細かさを倍にしながら5枚重ねる
  float soft(vec2 p, int n, int seed) {
    p *= float(n); ivec2 i = ivec2(floor(p)); vec2 f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); float c[4];
    for (int k = 0; k < 4; k++) {
      ivec2 b = ivec2(k & 1, k >> 1);
      c[k] = dot(hash3(ivec3((i + b + n) % n, seed)).xy * 2.0 - 1.0, f - vec2(b));
    }
    return mix(mix(c[0], c[1], u.x), mix(c[2], c[3], u.x), u.y);
  }
  float layers(vec2 p, int n, int seed) {
    float v = 0.0, a = 0.9;
    for (int k = 0; k < 5; k++) { v += a * soft(p, n, seed + k); n *= 2; a *= 0.5; }
    return v;
  }
  // 細胞のような模様。いちばん近い点までの距離と、2番目との差（差が0の所が、泡と泡の境目）
  vec2 cell(vec2 p, int n) {
    p *= float(n); ivec2 i = ivec2(floor(p)); vec2 f = fract(p); float a = 9.0, b = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      ivec2 c = ivec2(x, y); float d = length(vec2(c) + hash3(ivec3((i + c + n) % n, n)).xy - f);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    return vec2(a, b - a);
  }
  void main() {
    vec2 warp = vec2(layers(vUv, 6, 1), layers(vUv, 6, 11));             // 渦でかき混ぜるように位置をずらし、規則正しさを消す
    float web = 0.0, patches = clamp(layers(vUv, 5, 21) + 0.5, 0.0, 1.0);
    for (int k = 0; k < 3; k++) {                                        // 大きさの違う網を、3枚重ねる
      float edge = cell(vUv + warp * 0.05 / float(k + 1), 7 << k).y;
      web = max(web, (1.0 - smoothstep(0.0, 0.42, edge)) * (1.0 - 0.18 * float(k)));
    }
    float bubbles = clamp(1.0 - 0.6 * cell(vUv, 90).x - 0.5 * cell(vUv, 170).x, 0.0, 1.0);
    o = vec4(clamp(web * 0.75 + patches * 0.35 - 0.05, 0.0, 1.0), bubbles, patches, 1.0);
  }`), foamTexture);

// 放射状の網。中心ほど細かく、カメラと一緒に動かして、手前から水平線までを1枚で覆う
const RINGS = LIGHT ? 210 : 420, SECTORS = LIGHT ? 192 : 384, R_NEAR = 0.6;
function radialGrid(grow) {   // growは、1つ外側の輪で半径が増える割合（の対数）
  const pos = new Float32Array((RINGS * SECTORS + 1) * 3), index = [];
  for (let r = 0; r < RINGS; r++) for (let s = 0; s < SECTORS; s++) {
    const a = (s + (r % 2) * 0.5) / SECTORS * Math.PI * 2, d = R_NEAR * Math.exp(grow * r), i = (r * SECTORS + s) * 3;
    pos[i] = Math.cos(a) * d; pos[i + 2] = Math.sin(a) * d;
    if (r === RINGS - 1) { index.push(RINGS * SECTORS, (s + 1) % SECTORS, s); continue; }   // 中心の穴をふさぐ
    const n = (s + 1) % SECTORS, p = r * SECTORS + s, q = r * SECTORS + n, u = p + SECTORS, v = q + SECTORS;
    if (r % 2) index.push(p, q, v, p, v, u); else index.push(p, q, u, q, v, u);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(index), 1));
  return geometry;
}

const WAVE_GLSL = `
  uniform sampler2D tDisp0, tDisp1, tDisp2, tSlope0, tSlope1, tSlope2; uniform vec3 uPatch, uUse;
  // size(m)より細かい波は、なめらかにならした画像（ミップマップ）から引く
  float lodFor(float size, float patchSize) { return max(0.0, log2(size * ${N}.0 / patchSize)); }
  vec3 waveAt(vec2 p, float size) {
    return textureLod(tDisp0, p / uPatch.x, lodFor(size, uPatch.x)).xyz * uUse.x
      + textureLod(tDisp1, p / uPatch.y, lodFor(size, uPatch.y)).xyz * uUse.y + textureLod(tDisp2, p / uPatch.z, lodFor(size, uPatch.z)).xyz * uUse.z;
  }
`;
const seaUniforms = {
  ...cloudUniforms, ...waveUniforms, tPano: { value: pano.texture }, tFoam: { value: foamTexture.texture },
  uSunPower: { value: SUN_POWER }, uSunColor: { value: new THREE.Color() },
  uDeep: { value: new THREE.Color(0.0035, 0.019, 0.034) },      // 深い海の色
  uScatter: { value: new THREE.Color(0.012, 0.085, 0.105) },    // 光が透けたときの色
  uFog: { value: 1 / 20000 }, uCrest: { value: 1 }, uStreak: { value: 0 },   // かすみの濃さ、波の峰の高さの目安（m）、強い風で泡が筋になる割合
  uMirror: { value: 1 }, uRough: { value: 1 }, uGlint: { value: 1 }, uThrough: { value: 1 }, uFoam: { value: 1 },   // 光の種類ごとの強さ
};
// 船や島が海面に足すもの（泡・映り込み・影・傾き・穴・水の中の色）の差し込み口。何も無いときの既定
const SEA_ALONE = `
  float extraFoam(vec2 p) { return 0.0; }
  vec4 extraReflection(vec3 p, vec3 r, float rough) { return vec4(0.0); }
  float extraShadow(vec3 p) { return 1.0; }
  vec2 extraSlope(vec2 p) { return vec2(0.0); }
  bool extraHole(vec3 p) { return false; }
  vec3 extraBody(vec3 p, vec3 body, vec3 light) { return body; }
`;
function makeWater(extra = SEA_ALONE, extraUniforms = {}, reach = 22000) {   // reachは、海の網を広げる距離（m）
  const grow = Math.log(reach / R_NEAR) / (RINGS - 1), water = new THREE.Mesh(radialGrid(grow), new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, uniforms: { ...seaUniforms, ...extraUniforms },
    vertexShader: 'precision highp sampler2D;' + WAVE_GLSL + `
      out vec3 vW; out vec2 vP; out float vLift;   // 動いた後の位置、動く前の位置、高さ
      void main() {
        vP = position.xz + cameraPosition.xz;
        vec3 w = waveAt(vP, length(position.xz) * ${grow.toFixed(5)});   // その距離での、頂点の間隔に合わせてならす
        vLift = w.y; vW = vec3(vP.x, 0.0, vP.y) + w;
        gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
      }`,
    fragmentShader: 'precision highp sampler2D; precision highp sampler3D;' + AIR_GLSL + CLOUD_GLSL + WAVE_GLSL + `
      uniform sampler2D tPano, tFoam; uniform vec3 uSun, uSunColor, uDeep, uScatter;
      uniform float uSunPower, uFog, uCrest, uStreak, uMirror, uRough, uGlint, uThrough, uFoam;
      in vec3 vW; in vec2 vP; in float vLift; out vec4 o;
      ` + extra + `
      vec3 skyAt(vec3 d, float lod) { vec2 uv = skyUv(d); return textureLod(tPano, vec2(uv.x, max(uv.y, 0.012)), lod).rgb * uSunPower; }
      float schlick(float c) { return 0.02 + 0.98 * pow(1.0 - clamp(c, 0.0, 1.0), 5.0); }   // フレネル：水は、浅い角度ほど鏡になる
      // 正規分布の確率密度と、その累積
      float pdf(float x) { return 0.39894228 * exp(-0.5 * x * x); }
      float cdf(float x) {
        float t = 1.0 / (1.0 + 0.33267 * abs(x)), r = 1.0 - pdf(x) * t * (0.4361836 + t * (-0.1201676 + t * 0.9372980));
        return x < 0.0 ? 1.0 - r : r;
      }
      float hidden(float a) { return max(pdf(a) / a - (1.0 - cdf(a)), 0.0); }   // 波どうしが隠し合う量

      void main() {
        if (extraHole(vW)) discard;
        vec3 toEye = cameraPosition - vW; float dist = length(toEye); vec3 v = toEye / dist;

        // xyが傾きの平均、zwが2乗の平均。「2乗の平均 − 平均の2乗」が、画素より細かい波のばらつきになる
        vec4 s0 = texture(tSlope0, vP / uPatch.x, 0.6) * uUse.x;
        vec4 s1 = texture(tSlope1, vP / uPatch.y, 0.6) * uUse.y;
        vec4 s2 = texture(tSlope2, vP / uPatch.z, 0.6) * uUse.z;
        vec2 s = s0.xy + s1.xy + s2.xy + extraSlope(vW.xz);
        vec2 var = max(s0.zw - s0.xy * s0.xy, 0.0);
        var += max(s1.zw - s1.xy * s1.xy, 0.0);
        var += max(s2.zw - s2.xy * s2.xy, 0.0);
        var = var * uRough + 0.0009;

        // 見えているのは、こちらを向いた斜面だけ。その分、平均の傾きを手前へ寄せる
        vec2 e = normalize(v.xz + 1e-5);
        float sv = sqrt(dot(var, e * e)), t = v.y / max(length(v.xz), 1e-4) - dot(s, e), a = t / sv;
        float shift = sv * sv * cdf(a) / max(t * cdf(a) + sv * pdf(a), 1e-4);
        shift = max(shift, 0.4 * sv - t);                                    // 平均の面が大きく裏を向いた所でも、手前まで寄せる
        vec2 seen = s - var * e / (sv * sv) * shift;                         // 見えている斜面の、傾きの平均
        vec3 n = normalize(vec3(-seen.x, 1.0, -seen.y));

        // 空の映り込み。ばらつきが大きいほど、ぼけた空を引く。空の画像は、地平線の近くほど縦に細かい
        vec3 r = reflect(-v, n); float rough = sqrt(max(var.x, var.y));
        r.y = sqrt(r.y * r.y + rough * rough * 0.5); r = normalize(r);       // ばらつきのある面が、水平線ちょうどの細い線だけを映すことはない
        float tall = max(0.5 / max(skyUv(r).y, 0.05), 1.0);                  // 縦の細かさ（横を1とする）
        vec3 sky = skyAt(r, clamp(log2(rough * 2.0 * ${PANO_W}.0 / TAU * tall), 0.0, 7.0));
        vec4 thing = extraReflection(vW, r, rough); sky = mix(sky, thing.rgb, thing.a);

        // 太陽の光。雲と船の影を掛ける。水の中へ入る光は、影の中でも周りから回り込む
        float clouds = cloudShade(vW, uSun), blocked = extraShadow(vW);
        vec3 sunL = uSunColor * clouds * blocked, sunIn = uSunColor * clouds * mix(0.45, 1.0, blocked);
        vec3 skyMean = textureLod(tPano, vec2(0.5, 0.55), 8.0).rgb * uSunPower;   // 空全体の平均の色

        // 太陽の反射。傾きの分布から「ちょうど太陽を映す面」の割合を求める
        vec3 h = normalize(uSun + v);
        vec2 z = -h.xz / h.y - s, sh = normalize(uSun.xz + 1e-5);
        float D = exp(-0.5 * dot(z * z / var, vec2(1.0))) / (TAU * sqrt(var.x * var.y));
        float ls = hidden(max((uSun.y / max(length(uSun.xz), 1e-4) - dot(s, sh)) / sqrt(dot(var, sh * sh)), 0.01));
        float lv = hidden(max(a, 0.01));                                     // 太陽の側と、見る側のそれぞれで隠れる分
        float area = (1.0 + ls + lv) * 4.0 * pow(max(h.y, 0.05), 4.0) * max(v.y - dot(s, v.xz), 0.03);
        float glint = D * schlick(dot(v, h)) / area * uGlint;

        // 水の中から返ってくる光：深い海の色と、波の薄い峰を透ける光
        float lift = clamp(vLift / uCrest * 0.8 + 0.2, 0.0, 1.5);            // 波の高い所ほど大きい
        float facing = pow(max(dot(uSun, -v), 0.0), 3.0);                    // 太陽に向かって見るほど大きい
        float behind = pow(clamp(0.5 - 0.5 * dot(uSun, n), 0.0, 1.0), 2.0);  // 太陽と反対を向いた斜面ほど大きい
        float through = lift * lift * facing * behind * 0.9;
        vec3 body = uDeep * (skyMean * 0.9 + sunIn * max(uSun.y, 0.0) * 0.5);
        body += uScatter * (sunIn * (through + 0.032 * max(dot(n, uSun), 0.0) * lift) + skyMean * 0.05 * lift) * uThrough;
        body = extraBody(vW, body, sunIn * max(uSun.y, 0.0) / PI + skyMean);

        // 泡の量（0〜1）。大きな波の泡と、中くらいの波の泡のうち、波の高い所にある分
        float old = texture(tDisp0, vP / uPatch.x).a, high = smoothstep(-0.2, 0.7, vLift / uCrest);
        float fresh = texture(tDisp1, vP / uPatch.y).a * uUse.y * high;
        // 泡の模様。風下の向き（0.5ラジアン）へ引き伸ばした大きな模様と、小さな模様を重ねる
        vec2 q = vec2(dot(vP, vec2(0.878, 0.479)), dot(vP, vec2(-0.479, 0.878)));    // 風下へ向かう軸と、それに直交する軸での位置（m）
        vec3 big = texture(tFoam, q * vec2(0.6, 1.0) / 11.0).rgb, small = texture(tFoam, vP.yx / 4.3 + 0.3).rgb;
        // 強い風では、残った泡が吹き寄せられて、風下へ伸びる細い筋になる
        float lane = texture(tFoam, q * vec2(0.05, 1.0) / 19.0 + 0.13).r + 0.7 * texture(tFoam, q * vec2(0.08, 1.0) / 61.0).b;
        float streak = uStreak * smoothstep(1.2, 1.48, lane) * 0.6;
        float amount = clamp(((old + fresh * 0.5) * (0.5 + big.b) + streak) * uFoam + extraFoam(vW.xz), 0.0, 1.0);
        // 模様の濃い所から順に、量と同じ割合の面積を塗る。cutは、模様の濃さの分布から決めた、切り取る高さ
        float grain = big.r * 0.55 + small.r * 0.35 + small.g * 0.1;
        float cut = 0.81 - 0.34 * amount - 0.12 * pow(amount, 8.0);
        float near = smoothstep(cut - 0.05, cut + 0.05, grain) * smoothstep(0.02, 0.1, amount);
        float thick = smoothstep(cut - 0.05, cut + 0.3, grain);              // 塊の内側ほど厚く、縁は水が透ける
        // 1画素が模様より広い範囲を覆う遠くでは、塗られた面積の割合だけを残す
        float foot = max(length(dFdx(vP)), length(dFdy(vP)));
        float foam = mix(near * mix(0.5, 1.0, thick), amount * 0.8, smoothstep(0.4, 4.0, foot));
        body += uScatter * (sunIn * 0.35 + skyMean) * amount * 0.3;      // 巻き込まれた気泡で、泡の周りの水が明るむ
        vec3 fn = normalize(vec3(-s.x * 1.3, 1.0, -s.y * 1.3) + vec3(small.g - 0.5 + big.r - 0.45, 0.0, small.r - 0.45) * 0.8);
        // 泡は中まで光が回るので、陰の側も、まわりの光で白く見える
        vec3 around = mix(skyMean, vec3(dot(skyMean, vec3(0.2126, 0.7152, 0.0722))), 0.4);
        vec3 foamL = 0.8 * (sunL * (0.6 * max(dot(fn, uSun), 0.0) + 0.4 * max(uSun.y, 0.0)) / PI + around) * (0.42 + 0.4 * small.g + 0.45 * thick);

        vec3 c = mix(mix(body, sky, schlick(max(dot(n, v), 0.02)) * uMirror) + sunL * glint, foamL, foam);
        c = mix(skyAt(normalize(vec3(-v.x, 0.012, -v.z)), 5.5), c, exp(-dist * uFog));   // 遠くは、間の空気でかすむ
        o = vec4(min(c, 2000.0), 1.0);                                   // 半精度で表せる上限を超えないようにする
      }`,
  }));
  water.frustumCulled = false;
  scene.add(water);
  return water;
}

// ---- 天候：太陽・もや・雲・風をまとめて切り替える ----
let skyKey = '', waveKey = '', skyChanged = true;
function setWeather({ sun = 38, azimuth = 60, cover = 0.5, haze = 1, wind = 9, fetch = 90, swell = 1.6 }) {   // 風速(m/s)、風が吹き渡る距離(km)、うねりの高さ(m)
  const sky = [sun, azimuth, cover, haze].join(), sameSky = sky === skyKey;
  if (!sameSky) {                                                      // 風だけが変わったときは、空を描き直さない
    skyKey = sky;
    cloudUniforms.uCover.value = cover;
    if (airUniforms.uHaze.value !== haze) setHaze(haze);
    setSun(sun, azimuth);
    // 太陽の円（見かけの半径は約0.27度）が水平線に沈む間に、直接の光を消す
    const above = THREE.MathUtils.smoothstep(sun, -0.4, 0.3);
    seaUniforms.uSunColor.value.setRGB(...sunColorAt(sun)).multiplyScalar(SUN_POWER * above);
    seaUniforms.uFog.value = haze / 20000;
    skyChanged = true;
  }
  fetch = Math.min(fetch, 2.32 * wind * wind);                          // 弱い風の波は、この距離（km）で育ちきり、それ以上は大きくならない
  const key = [wind, fetch, swell].join();
  if (key === waveKey) return !sameSky;                                // 波の強さの表は作るのに時間がかかるので、風が変わったときだけ作り直す
  waveKey = key;
  buildSpectrum({ wind, fetch: fetch * 1000, swell });
  seaUniforms.uStreak.value = THREE.MathUtils.smoothstep(wind, 11, 19);
  seaUniforms.uCrest.value = Math.max(0.15, Math.hypot(0.0072 * Math.sqrt(fetch) * wind, swell * 0.3));   // 波の峰の高さの目安（m）
  view.floor = 0.4 + seaUniforms.uCrest.value * 3;                      // カメラの高さの下限（m）。波の峰より下へ行くと、海面が消えて見える
  return true;
}
// 空と波を1フレーム進める。最初と、止めている間に風が変わったときは、少し前の時刻から計算して泡をためておく
let foamKey = null;
function updateSea(t, dt) {
  const before = sharp;
  updateSky(t);
  if (before < SKY_TILES && sharp >= SKY_TILES) skyChanged = true;       // 空が細かく描けたら、物への映り込みも作り直す
  if (foamKey === null || (dt === 0 && foamKey !== waveKey)) {
    for (let i = 6; i > 0; i--) updateWaves(t - i * 0.5, 0.5, i === 6 ? 0 : undefined);
  }
  foamKey = waveKey;
  updateWaves(t, dt);
}

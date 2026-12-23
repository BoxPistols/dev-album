// 海面：網を波の高さへ動かし、画素ごとに、映り込み・太陽の反射・水の色・泡を重ねる。
// 計算の中身は「海面の光」で1つずつ作る。
import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { drawPass, makePass, type Uniforms } from "./passes";
import { AIR_GLSL, CLOUD_GLSL, HASH_GLSL } from "./sky";
import { waveGlsl } from "./waves";
import { useWorld } from "./World";

// 泡の模様。r：泡の残りやすさ（大きなむらと、ちぎれた網の目）、g：細かい気泡、b：大きなむら
const FOAM = /* glsl */ `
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
  }`;

const NEAR = 0.6, REACH = 22000;   // 海の網の、いちばん内側と外側の半径（m）

/** 放射状の網。中心ほど細かく、カメラと一緒に動かして、手前から水平線までを1枚で覆う */
function radialGrid(rings: number, sectors: number) {
  const grow = Math.log(REACH / NEAR) / (rings - 1);   // 1つ外側の輪で半径が増える割合（の対数）
  const position = new Float32Array((rings * sectors + 1) * 3), index: number[] = [];
  for (let r = 0; r < rings; r++) for (let s = 0; s < sectors; s++) {
    const a = (s + (r % 2) * 0.5) / sectors * Math.PI * 2, d = NEAR * Math.exp(grow * r), i = (r * sectors + s) * 3;
    position[i] = Math.cos(a) * d;
    position[i + 2] = Math.sin(a) * d;
    const next = (s + 1) % sectors, p = r * sectors + s, q = r * sectors + next, u = p + sectors, v = q + sectors;
    if (r === rings - 1) index.push(rings * sectors, next, s);   // 中心の穴をふさぐ
    else if (r % 2) index.push(p, q, v, p, v, u);
    else index.push(p, q, u, q, v, u);
  }
  const grid = new THREE.BufferGeometry();
  grid.setAttribute("position", new THREE.BufferAttribute(position, 3));
  grid.setIndex(index);
  return { grid, grow };
}

const vertexShader = (grow: number, n: number) => /* glsl */ `
  precision highp sampler2D;
  ${waveGlsl(n)}
  out vec3 vW; out vec2 vP; out float vLift;                         // 動いた後の位置、動く前の位置、高さ
  void main() {
    vP = position.xz + cameraPosition.xz;
    vec3 w = waveAt(vP, length(position.xz) * ${grow.toFixed(5)});   // その距離での、頂点の間隔に合わせてならす
    vLift = w.y; vW = vec3(vP.x, 0.0, vP.y) + w;
    gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
  }`;

// 陸が海面に足すもの：影・映り込み・浅瀬の色・岸で砕ける波の泡
const SHORE_GLSL = /* glsl */ `
  uniform sampler2D tShore, tMirror; uniform vec2 uShore;   // uShoreは、画像が覆う一辺と、測った距離の上限
  uniform float uLand, uShoal;                               // 陸があるか（0か1）、まわりが浅瀬か（浮かぶ物なら0）
  uniform mat4 uMirrorView, directionalShadowMatrix[1];
  // 陸までの距離（m）。遠くて測っていない所は、測れる上限の値になる
  float toShore(vec2 p) {
    if (uLand < 0.5) return uShore.y;
    vec2 uv = vec2(-p.x, p.y) / uShore.x + 0.5;
    if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return uShore.y;
    return texture(tShore, uv).r * uShore.y;
  }
  // 陸の影。Three.jsの関数は、影の縁を画素ごとの乱数でぼかす。太陽の反射の上では、その粒が点々に見えるので、決まった16点でならす
  float landShadow(vec3 p) {
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      vec4 q = directionalShadowMatrix[0] * vec4(p, 1.0); vec3 c = q.xyz / q.w; float lit = 0.0;
      if (any(lessThan(c, vec3(0.0))) || any(greaterThan(c, vec3(1.0)))) return 1.0;
      vec2 texel = 1.4 / directionalLightShadows[0].shadowMapSize;
      for (int i = 0; i < 16; i++) lit += texture(directionalShadowMap[0], vec3(c.xy + (vec2(i % 4, i / 4) - 1.5) * texel, c.z));
      return lit / 16.0;
    #else
      return 1.0;
    #endif
  }
  // 反射した光線が陸に当たる点を、陸までの距離から見積もり、折り返したカメラの画像から色を引く
  vec4 landReflection(vec3 p, vec3 r, float rough, float shore) {
    if (uLand < 0.5) return vec4(0.0);
    float level = max(length(r.xz), 0.05), run = shore < uShore.y - 0.5 ? shore * 1.25 + 1.5 : max(length(p.xz) - 22.0, 16.0);
    vec4 q = uMirrorView * vec4(vec3(p.x, 0.0, p.z) + r * (run / level), 1.0);
    vec2 uv = q.xy / q.w * 0.5 + 0.5;
    if (q.w < 0.0 || any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return vec4(0.0);
    float blur = log2(max(rough * run * float(textureSize(tMirror, 0).y) / q.w * 1.6, 1.0));
    return textureLod(tMirror, uv, min(blur, 5.0));
  }
  // 岸で砕ける波。岸へ寄せる縞に、泡の模様でむらを付ける
  float surf(vec2 p, float shore) {
    if (shore > uShore.y - 0.5) return 0.0;
    float rag = texture(tFoam, p / 23.0).b * 0.6 + texture(tFoam, p / 9.0).r * 0.4 - 0.48, d = shore * mix(4.0, 1.0, uShoal) + rag * 4.0;
    float surge = 0.5 + 0.5 * sin(d * 1.15 + uTime * 0.85 + texture(tFoam, p / 97.0).b * 9.0);
    float strong = clamp(0.5 + uCrest * 0.6, 0.0, 1.3) * mix(0.35, 1.0, uShoal);
    return ((1.0 - smoothstep(0.4, 2.6 + surge * 2.6, d)) * 0.95 + exp(-max(d, 0.0) * 0.22) * (0.16 + 0.75 * surge * surge)) * strong;
  }
`;

const fragmentShader = (n: number, width: number) => /* glsl */ `
      precision highp sampler2D; precision highp sampler3D;
      #include <common>
      #undef PI
      #undef saturate
      #include <packing>
      #include <shadowmap_pars_fragment>
      ${AIR_GLSL}${CLOUD_GLSL}${waveGlsl(n)}
      uniform sampler2D tPano, tFoam; uniform vec3 uSun, uSunColor, uDeep, uScatter;
      uniform float uSunPower, uFog, uCrest, uStreak, uMirror, uRough, uGlint, uThrough, uFoam;
      in vec3 vW; in vec2 vP; in float vLift; out vec4 o;
      ${SHORE_GLSL}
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
        vec3 toEye = cameraPosition - vW; float dist = length(toEye); vec3 v = toEye / dist;

        // xyが傾きの平均、zwが2乗の平均。「2乗の平均 − 平均の2乗」が、画素より細かい波のばらつきになる
        vec4 s0 = texture(tSlope0, vP / uPatch.x, 0.6) * uUse.x;
        vec4 s1 = texture(tSlope1, vP / uPatch.y, 0.6) * uUse.y;
        vec4 s2 = texture(tSlope2, vP / uPatch.z, 0.6) * uUse.z;
        vec2 s = s0.xy + s1.xy + s2.xy;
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
        vec3 sky = skyAt(r, clamp(log2(rough * 2.0 * ${width}.0 / TAU * tall), 0.0, 7.0));
        float shore = toShore(vW.xz);
        vec4 land = landReflection(vW, r, rough, shore); sky = sky * (1.0 - land.a) + land.rgb;

        // 太陽の光。雲と陸の影を掛ける。水の中へ入る光は、影の中でも周りから回り込む
        float clouds = cloudShade(vW, uSun), blocked = landShadow(vW);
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
        body += uScatter * (sunIn * max(uSun.y, 0.0) / PI + skyMean) * exp(-shore * 0.28) * 0.9 * uShoal;   // 岸に近いほど浅く、底で返った光が混じる

        // 泡の量（0〜1）。大きな波の泡と、中くらいの波の泡のうち、波の高い所にある分
        float old = texture(tDisp0, vP / uPatch.x).a, high = smoothstep(-0.2, 0.7, vLift / uCrest);
        float fresh = texture(tDisp1, vP / uPatch.y).a * uUse.y * high;
        // 泡の模様。風下の向き（0.5ラジアン）へ引き伸ばした大きな模様と、小さな模様を重ねる
        vec2 q = vec2(dot(vP, vec2(0.878, 0.479)), dot(vP, vec2(-0.479, 0.878)));    // 風下へ向かう軸と、それに直交する軸での位置（m）
        vec3 big = texture(tFoam, q * vec2(0.6, 1.0) / 11.0).rgb, small = texture(tFoam, vP.yx / 4.3 + 0.3).rgb;
        // 強い風では、残った泡が吹き寄せられて、風下へ伸びる細い筋になる
        float lane = texture(tFoam, q * vec2(0.05, 1.0) / 19.0 + 0.13).r + 0.7 * texture(tFoam, q * vec2(0.08, 1.0) / 61.0).b;
        float streak = uStreak * smoothstep(1.2, 1.48, lane) * 0.6;
        float amount = clamp(((old + fresh * 0.5) * (0.5 + big.b) + streak) * uFoam + surf(vW.xz, shore), 0.0, 1.0);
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
        #define gl_FragColor o
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`;

/** 海面 */
export default function Ocean() {
  const { gl, scene } = useThree();
  const { sky, waves, shore, wind, time, modest } = useWorld();

  const made = useMemo(() => {
    const { grid, grow } = radialGrid(modest ? 210 : 420, modest ? 192 : 384);
    const size = modest ? 512 : 1024, foam = new THREE.WebGLRenderTarget(size, size, {
      depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
      minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8,
    });
    const own: Uniforms = {
      tFoam: { value: foam.texture },
      uDeep: { value: new THREE.Color(0.0035, 0.019, 0.034) },      // 深い海の色
      uScatter: { value: new THREE.Color(0.012, 0.085, 0.105) },    // 光が透けたときの色
      uFog: { value: 1 / 20000 },                                   // かすみの濃さ
      uMirror: { value: 1 }, uRough: { value: 1 }, uGlint: { value: 1 }, uThrough: { value: 1 }, uFoam: { value: 1 },
    };
    const water = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, lights: true,                       // 影の画像を、Three.jsから受け取る
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...sky.uniforms, ...waves.uniforms, ...shore.uniforms, ...own },
      vertexShader: vertexShader(grow, waves.n), fragmentShader: fragmentShader(waves.n, sky.width),
    });
    return { grid, foam, water, foamPass: makePass(HASH_GLSL + FOAM), last: 0 };
  }, [sky, waves, shore, modest]);

  useEffect(() => {
    drawPass(gl, made.foamPass, made.foam);
    return () => [made.grid, made.foam, made.water, made.foamPass].forEach((item) => item.dispose());
  }, [gl, made]);

  useFrame(({ camera }) => {
    waves.update({ wind, fetch: 60, swell: 0.7 }, time.value, time.value - made.last);
    made.last = time.value;
    shore.reflect(scene, camera as THREE.PerspectiveCamera);
  }, -1);

  return <mesh geometry={made.grid} material={made.water} frustumCulled={false} receiveShadow />;
}

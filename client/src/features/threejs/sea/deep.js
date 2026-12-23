// ---- 水中の光：波で曲がった太陽の光を集めて、海底の模様・光の筋・水面の裏側を同じ光で照らす ----
const FOCUS = 9;                              // 光の揺らぎを計算する深さ（m）。海底の平均の深さに合わせる
const CAUSTIC_SIZE = LIGHT ? 512 : 1024;
const caustics = hdrTarget(CAUSTIC_SIZE, CAUSTIC_SIZE, {
  wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 4,
  minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true,
});
const THINGS = 12;                            // 影を落とす物の数の上限
const deepUniforms = {
  ...cloudUniforms, ...waveUniforms,
  tPano: { value: pano.texture }, tCaustic: { value: caustics.texture }, uSunPower: { value: SUN_POWER },
  uSunColor: seaUniforms.uSunColor,           // 空気の中の太陽の光
  uSunIn: { value: new THREE.Color() },       // 水面を通り抜けた太陽の光
  uSkyIn: { value: new THREE.Color() },       // 水面を通り抜けた空の光（全方向の平均）
  uSunWater: { value: new THREE.Vector3(0, 1, 0) },            // 水中から見た太陽の向き
  uAbsorb: { value: new THREE.Vector3(0.34, 0.076, 0.040) },   // 水が吸う割合（1mあたり、赤・緑・青）
  uMurk: { value: 0.05 },                     // 水中の粒が散らす割合（1mあたり）
  uCaustic: { value: 1 }, uAbsorbOn: { value: 1 }, uShaft: { value: 1 },
  uThings: { value: Array.from({ length: THINGS }, () => new THREE.Vector4(0, 99, 0, 0)) },   // 物を囲む球（中心と半径）
};

// 光の揺らぎ：水面の格子を、光が曲がって届く海底の位置へ動かして描く。マスが縮んだ所ほど、光が集まって明るい
const causticPass = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3, uniforms: deepUniforms, side: THREE.DoubleSide, depthTest: false, depthWrite: false,
  transparent: true, blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,          // 重なった光は足し合わせる
  vertexShader: `precision highp sampler2D;
    uniform sampler2D tSlope1; uniform vec3 uSun, uPatch; out vec2 vFrom;
    void main() {
      vec2 at = (position.xy + 0.5) * 1.2 - 0.1;                 // 端の外から入る光も拾えるよう、1割ずつ広げる
      vec2 s = textureLod(tSlope1, at, 0.0).xy;                  // 水面の傾き
      vec3 bent = refract(-uSun, normalize(vec3(-s.x, 1.0, -s.y)), 1.0 / 1.33);
      vec3 plain = refract(-uSun, vec3(0.0, 1.0, 0.0), 1.0 / 1.33);
      vec2 shift = (plain.xz / plain.y - bent.xz / bent.y) * ${FOCUS}.0;   // 平らな水面を通ったときからのずれ（m）
      vFrom = at * uPatch.y;
      gl_Position = vec4((at + shift / uPatch.y) * 2.0 - 1.0, 0.0, 1.0);
    }`,
  fragmentShader: `
    uniform vec3 uPatch; in vec2 vFrom; out vec4 o;
    void main() {
      vec2 a = dFdx(vFrom), b = dFdy(vFrom); float texel = uPatch.y / ${CAUSTIC_SIZE}.0;
      float gather = abs(a.x * b.y - a.y * b.x) / (texel * texel);   // 元の面積 ÷ 届いた面積
      o = vec4(vec3(min(gather, 24.0)), 1.0);
    }`,
});
const causticGrid = LIGHT ? 154 : 308;
const causticMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, causticGrid, causticGrid), causticPass);
causticMesh.frustumCulled = false;
const causticScene = new THREE.Scene();
causticScene.add(causticMesh);
function updateCaustics() {
  renderer.setRenderTarget(caustics);
  renderer.clear();
  renderer.render(causticScene, quadCamera);
}

// 水の中を進む光。海底・水面の裏側・魚・光の筋が、すべてこの式を使う
const DEEP_GLSL = `
  uniform sampler2D tCaustic; uniform vec3 uSunIn, uSkyIn, uSunWater, uAbsorb;
  uniform float uMurk, uCaustic, uAbsorbOn;
  vec3 lost() { return uAbsorb * uAbsorbOn + uMurk; }              // 1mで失われる割合
  vec3 sinking() { return uAbsorb * uAbsorbOn + uMurk * 0.25; }    // 上から届く光が減る割合。前へ散った分は、下まで届く
  // 粒に当たった光が、どの向きへ散るか。cは進む向きとの角度の余弦で、1に近い前向きほど強い
  float forward(float c) {
    const float g = 0.8; float k = 1.0 + g * g - 2.0 * g * c;
    return 0.0795775 * (1.0 - g * g) / (k * sqrt(k));
  }
  // 位置pに届く太陽の光。太陽へ向かって水面までさかのぼり、その場所の光の揺らぎを読む
  vec3 sunAt(vec3 p, float blur) {
    float z = max(-p.y, 0.0);
    vec2 q = (p.xz + uSunWater.xz / uSunWater.y * z) / ${PATCH[1]}.0, c = uSunWater.xz * 0.0011;
    float lod = blur + 4.5 * (1.0 - min(z / ${FOCUS}.0, 1.0));     // 浅い所では、まだ光が集まっていない
    // 青い光ほど大きく曲がるので、赤・緑・青を少しずつずらした所から引く
    float r = textureLod(tCaustic, q + c, lod).r, g = textureLod(tCaustic, q, lod).r, b = textureLod(tCaustic, q - c, lod).r;
    return uSunIn * exp(-sinking() * z / uSunWater.y) * mix(vec3(1.0), vec3(r, g, b), uCaustic);
  }
  vec3 skyAtDepth(float y) { return uSkyIn * exp(sinking() * min(y, 0.0) * 1.2); }
  // 高さyの水が、向きdから見てどれだけ光って見えるか（散らばった光）。太陽の側ほど明るい
  vec3 glow(float y, vec3 d) {
    vec3 sun = uSunIn * exp(sinking() * min(y, 0.0) / uSunWater.y);
    return uMurk * (sun * mix(0.012, forward(dot(d, uSunWater)), 0.35) + skyAtDepth(y) * 0.12);
  }
  // 向きdへ、どこまでも続く水の色
  vec3 openWater(float y, vec3 d) { return glow(y, d) / max(lost() - sinking() * d.y, 0.012); }
  // 目からpまでの水。物の光は弱まり、間の水で散った光が加わる
  vec3 throughWater(vec3 c, vec3 p) {
    vec3 d = p - cameraPosition; float s = length(d); d /= s;
    vec3 a = max(lost() - sinking() * d.y, 0.012);
    return c * exp(-lost() * s) + glow(cameraPosition.y, d) * (1.0 - exp(-a * s)) / a;
  }
`;
// 水の中にある物の表面の色
const THING_GLSL = `
  uniform vec4 uThings[${THINGS}];
  // 周りの物（球で近似）が、太陽と空の光をどれだけ残すか。xが太陽、yが空
  vec2 shade(vec3 p, vec3 n) {
    vec2 k = vec2(1.0);
    for (int i = 0; i < ${THINGS}; i++) {
      vec3 c = uThings[i].xyz - p; float r = uThings[i].w, d = max(length(c), r * 0.7);
      if (r <= 0.0) continue;
      float along = dot(c, uSunWater), miss = length(c - uSunWater * along);   // 太陽への道のりと、球の中心とのすき間
      k.x *= mix(1.0, smoothstep(r * 0.55, r * 1.25, miss), smoothstep(-r * 0.2, r * 0.6, along));
      k.y *= 1.0 - 0.85 * max(dot(n, c / d) * 0.6 + 0.4, 0.0) * r * r / (d * d);
    }
    return k;
  }
  // 太陽と空の光を受け、海底ではね返った光も少し受ける。wrapを上げると、薄い物のように裏まで光が回る
  vec3 surface(vec3 albedo, vec3 p, vec3 n, float wrap) {
    vec2 k = shade(p + n * 0.02, n);
    float facing = max((dot(n, uSunWater) + wrap) / (1.0 + wrap), 0.0);
    vec3 sun = sunAt(p, 0.0) * facing * k.x / 3.14159;
    vec3 sky = skyAtDepth(p.y) * (0.55 + 0.45 * n.y) * k.y;
    vec3 floorLight = sunAt(p, 2.5) * uSunWater.y * 0.16 * max(0.5 - n.y * 0.5, 0.0) * k.y;
    return albedo * (sun + sky + floorLight);
  }
`;
const DEEP_HEAD = 'precision highp sampler2D; precision highp sampler3D; uniform float uTime;';
const deepMaterial = (vertexShader, fragmentShader, options = {}) => new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3, vertexShader: DEEP_HEAD + vertexShader,
  fragmentShader: DEEP_HEAD + 'uniform sampler3D tNoise; out vec4 o;' + DEEP_GLSL + THING_GLSL + fragmentShader,
  ...options, uniforms: { ...deepUniforms, ...options.uniforms },
});

// 背景：どこまでも続く水
const openSea = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), deepMaterial(`
  uniform mat4 uInverse; out vec3 vDir;
  void main() {
    vec4 p = uInverse * vec4(position.xy, 1.0, 1.0);
    vDir = p.xyz / p.w - cameraPosition;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }`, `
  in vec3 vDir;
  void main() { o = vec4(openWater(cameraPosition.y, normalize(vDir)), 200.0); }`,
{ depthTest: false, depthWrite: false, uniforms: { uInverse: backdrop.material.uniforms.uInverse } }));
openSea.frustumCulled = false; openSea.renderOrder = -10;

// 水面の裏側：真上の円の中だけに空が見え（スネルの窓）、外側は水中を映す鏡になる
const ceilingGrow = Math.log(22000 / R_NEAR) / (RINGS - 1);       // 水面の格子を、22kmまで広げる
const ceiling = new THREE.Mesh(radialGrid(ceilingGrow), deepMaterial(WAVE_GLSL + `
  out vec3 vW; out vec2 vP;
  void main() {
    vP = position.xz + cameraPosition.xz;
    vW = vec3(vP.x, 0.0, vP.y) + waveAt(vP, length(position.xz) * ${ceilingGrow.toFixed(5)});
    gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
  }`, AIR_GLSL + WAVE_GLSL + `
  uniform sampler2D tPano; uniform vec3 uSun, uSunColor; uniform float uSunPower; in vec3 vW; in vec2 vP;
  void main() {
    vec3 d = normalize(vW - cameraPosition);
    vec2 s = texture(tSlope0, vP / uPatch.x).xy + texture(tSlope1, vP / uPatch.y).xy + texture(tSlope2, vP / uPatch.z).xy;
    vec3 n = normalize(vec3(s.x, -1.0, s.y));                      // 水の側を向いた法線
    vec3 r = reflect(d, n); r.y = -abs(r.y);
    vec3 mirror = openWater(vW.y, r), up = refract(d, n, 1.33), c = mirror;
    if (dot(up, up) > 0.0) {                                       // 0なら全反射で、空は見えない
      float k = 0.02 + 0.98 * pow(1.0 - max(dot(up, -n), 0.0), 5.0);
      vec2 at = skyUv(normalize(vec3(up.x, max(up.y, 0.004), up.z)));
      vec3 sky = textureLod(tPano, at, 1.0).rgb * uSunPower;
      sky += uSunColor * 500.0 * smoothstep(0.9975, 0.9997, dot(up, uSun));   // 太陽。波で形が崩れる。水へ入る割合は、下のmixで掛かる
      c = mix(sky, mirror, k);
    }
    o = vec4(throughWater(c, vW), distance(vW, cameraPosition));
  }`, { side: THREE.DoubleSide }));
ceiling.frustumCulled = false;
scene.add(openSea, ceiling);

// ---- 光の筋：視線に沿って水の中を進み、光の揺らぎで明るくなった水を足し合わせる ----
const shaftTarget = hdrTarget(1, 1);
const shaftPass = makePass(DEEP_GLSL + `
  uniform sampler2D tScene; uniform mat4 uInverse; uniform vec3 uEye; uniform float uSeed; in vec2 vUv; out vec4 o;
  void main() {
    vec4 far = uInverse * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 d = normalize(far.xyz / far.w - uEye);
    const int STEPS = ${LIGHT ? 16 : 32};
    float dt = min(texture(tScene, vUv).a, 24.0) / float(STEPS);   // 下描きの4つ目の値には、物までの距離を入れてある
    float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + uSeed);
    vec3 sum = vec3(0.0); float phase = mix(0.012, forward(dot(d, uSunWater)), 0.35);
    for (int i = 0; i < STEPS; i++) {
      float t = (float(i) + noise) * dt; vec3 p = uEye + d * t;
      if (p.y > -0.05) break;
      vec3 whole = uSunIn * exp(-sinking() * max(-p.y, 0.0) / uSunWater.y);
      sum += (sunAt(p, 1.0) - whole) * exp(-lost() * t) * dt;      // 平均の明るさは、もう水の色に入っているので、差だけを足す
    }
    o = vec4(sum * phase * uMurk, 1.0);
  }`, {
  ...deepUniforms, tScene: { value: hdr.texture }, uInverse: { value: new THREE.Matrix4() },
  uEye: { value: new THREE.Vector3() }, uSeed: { value: 0 },
});
const addPass = makePass(`
  uniform sampler2D tShaft; uniform float uShaft; in vec2 vUv; out vec4 o;
  void main() {
    vec2 px = 1.0 / vec2(textureSize(tShaft, 0)); vec3 c = vec3(0.0);
    for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) c += texture(tShaft, vUv + (vec2(x, y) - 0.5) * px).rgb;
    o = vec4(c / 16.0 * uShaft, 0.0);                              // 4×4画素でならして、ざらつきを消す
  }`, { tShaft: { value: shaftTarget.texture }, uShaft: deepUniforms.uShaft }, {
  transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
});
onScene.push(() => {
  const w = Math.max(4, hdr.width >> 1), h = Math.max(4, hdr.height >> 1), u = shaftPass.uniforms;
  if (shaftTarget.width !== w || shaftTarget.height !== h) shaftTarget.setSize(w, h);
  u.uInverse.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
  u.uEye.value.copy(camera.position);
  drawPass(shaftPass, shaftTarget);
  drawPass(addPass, hdr);
});

// 水面を通り抜けた光を、天候から求める。空の光は、晴れた日の空の平均として太陽の光に比例させる
function lightTheDeep() {
  const sun = airUniforms.uSun.value, u = deepUniforms;
  const inside = 1 - (0.02 + 0.98 * (1 - sun.y) ** 5);             // 水面ではね返らずに、中へ入る割合
  u.uSunIn.value.copy(seaUniforms.uSunColor.value).multiplyScalar(inside);
  u.uSkyIn.value.setRGB(0.05, 0.075, 0.1).multiplyScalar(SUN_POWER * (0.35 + 0.65 * sun.y));
  u.uSunWater.value.set(sun.x / 1.33, 0, sun.z / 1.33);            // 水に入ると、光は真下へ寄る
  u.uSunWater.value.y = Math.sqrt(1 - u.uSunWater.value.lengthSq());
  u.uSunIn.value.multiplyScalar(sun.y / u.uSunWater.value.y);      // 斜めに入った光の束は、水の中で太くなる分だけ薄まる
}

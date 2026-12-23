import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// ---- 画面：木の台を外した灯台を、水面の近くから見る ----
const wide = innerWidth > 560;                           // 縦長の枠では、少し離れて見る
Object.assign(view, { r: wide ? 12.4 : 15, theta: 0.5, phi: 1.47, minR: 6, maxR: 24 });
view.target.set(0, 1.62, 0);
camera.fov = 30;
camera.updateProjectionMatrix();
placeCamera();
lighthouse.children[0].visible = floor.visible = false;
lighthouse.position.y = 0.2;

// ---- 空：深い青から、地平線の橙へ。海も同じ式で、映る空の色を求める ----
const SKY = `vec3 sky(vec3 dir) {
    float up = max(dir.y, 0.0);
    float west = 0.5 + 0.5 * dot(normalize(dir.xz + 1e-5), vec2(-0.75, -0.66));
    vec3 low = vec3(0.018, 0.042, 0.105), high = vec3(0.0022, 0.0068, 0.028);
    vec3 c = mix(low, high, pow(min(up * 3.0, 1.0), 0.6));
    // 日の沈んだ側（west）の、地平線の近くだけを明るくする
    c += vec3(0.55, 0.19, 0.025) * exp(-up * 32.0) * (0.04 + 0.96 * pow(west, 5.0));
    return c + vec3(0.046, 0.018, 0.024) * exp(-up * 11.0) * (0.12 + 0.88 * pow(west, 2.5));
  }`;
const heaven = new THREE.Mesh(new THREE.SphereGeometry(170, 48, 32), new THREE.ShaderMaterial({
  side: THREE.BackSide,                                  // 大きな球の、内側の面だけを描く
  vertexShader: `varying vec3 vDir;
    void main() {
      vDir = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `varying vec3 vDir;
    ${SKY}
    void main() { gl_FragColor = vec4(sky(normalize(vDir)), 1.0); }`,
}));
relight({ key: 0, rim: 0, room: 0 });                    // 撮影台の照明を消す
const above = new THREE.Scene().add(heaven);
mirror.dispose();                                        // 撮影台の映り込みは、もう使わない
mirror = pmrem.fromScene(above, 0, 1, 200);
scene.environment = mirror.texture;                      // 金属とガラスに、空を映す
scene.add(heaven);
scene.add(new THREE.HemisphereLight(0x86a6d8, 0x2c2a30, 0.95));
const dusk = LAMPS[0].light;                             // 日の沈んだ側からの、弱い橙の光
dusk.color.set(1, 0.42, 0.16);
dusk.intensity = 2.6;
dusk.position.set(-10, 2.6, -1);

// ---- 岩：球の点を、向きごとに出し入れしてゆがませる ----
const rock = new MeshStandardMaterial({
  color: 0x86857f, ...plaster, normalScale: relief(1.6), flatShading: true,
});
const some = (n) => Math.abs(Math.sin(n * 12.99) * 43758.5) % 1;   // 番号で決まる、0〜1の値
function boulder(id, size, x, y, z) {
  const shape = new THREE.IcosahedronGeometry(1, 7), p = shape.attributes.position;
  const v = new Vector3(), [a, b, c] = [1, 2, 3].map((n) => some(id * 3 + n) * 9);
  const bump = (n) =>
    Math.sin(v.x * n + a) * Math.sin(v.y * n * 1.25 + b) * Math.sin(v.z * n * 1.1 + c);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(size * (0.9 + 0.5 * bump(2.3) + 0.16 * bump(7) + 0.07 * bump(19)));
    p.setXYZ(i, v.x, v.y * 0.85, v.z);
  }
  shape.computeVertexNormals();
  put(scene, shape, rock, x, y, z);
}
// 塔の足もとから外へ、同じ密さで並べる。1つごとに約137.5度回すと、すき間ができにくい
for (let i = 0; i < 60; i++) {
  const a = i * 2.39996, far = Math.sqrt(0.9 + 3.5 * i / 60);
  const size = 0.2 + some(i + 50) * 0.24;
  boulder(i + 9, size, Math.cos(a) * far, 0.24 - far * 0.12, Math.sin(a) * far);
}

// ---- 海：波の向きの画像を2枚重ねて流し、空と灯を映す ----
const water = new THREE.ShaderMaterial({
  uniforms: {
    waves: { value: normalMap(cloud(10, 5, 77), 6) },
    time: { value: 0 },
    from: { value: new Vector3(0, lamp.position.y + lighthouse.position.y, 0) },   // 灯の位置
  },
  vertexShader: `varying vec3 vAt;
    void main() {
      vAt = (modelMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
    }`,
  fragmentShader: `uniform sampler2D waves;
    uniform float time;
    uniform vec3 from;
    varying vec3 vAt;
    ${SKY}
    void main() {
      vec2 a = texture2D(waves, vAt.xz * 0.11 + vec2(0.012, 0.007) * time).xy;
      vec2 b = texture2D(waves, vAt.zx * 0.23 - vec2(0.009, 0.016) * time).xy;
      float dist = length(vAt - cameraPosition);
      vec3 look = (vAt - cameraPosition) / dist, to = from - vAt;
      vec2 slope = (a + b - 1.0) * 0.42 / (1.0 + dist * 0.03);   // 遠くの波ほど、平らにならす
      vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y)), bent = reflect(look, n);
      bent.y = abs(bent.y) + 0.05;
      // 空の映り込み。水面は、浅い角度で見るほど、よく映す
      float mirror = 0.02 + 0.98 * pow(1.0 - max(dot(-look, n), 0.0), 5.0);
      vec3 c = mix(vec3(0.002, 0.007, 0.014), sky(bent), mirror);
      // 灯の映り込み。波の面が、灯とカメラの真ん中を向く所ほど光る
      float c2 = pow(max(dot(normalize(normalize(to) - look), n), 0.05), 2.0);
      c += vec3(1.0, 0.55, 0.2) * 12.0 * exp(-(1.0 - c2) / c2 / 0.035) / dot(to, to);
      // 岩に当たる所の、白い波。水ぎわから離れるほど薄い
      float shore = abs(length(vAt.xz) - 2.15 - (a.x + b.y - 1.0) * 2.0);
      float lace = smoothstep(0.44, 0.6, texture2D(waves, vAt.xz * 1.1 + 0.03 * time).x);
      c += vec3(0.07, 0.08, 0.09) * lace * exp(-shore * 5.0);
      // 遠くは、地平線の空の色に溶かす
      float clear = exp(-dist * dist * 0.00005);
      gl_FragColor = vec4(mix(sky(vec3(look.x, 0.0, look.z)), c, clear), 1.0);
    }`,
});
scene.add(new THREE.Mesh(new THREE.CircleGeometry(165, 96).rotateX(-Math.PI / 2), water));

// ---- 明かり：灯室・窓・回る2本の光の筋 ----
paint.lamp.emissiveIntensity = 14;
paint.pane.emissive.set(0xffa040);
paint.pane.emissiveIntensity = 2.4;
lamp.castShadow = false;
const glow = new THREE.PointLight(0xffb866, 5);
glow.castShadow = true;
glow.shadow.mapSize.set(1024, 1024);
Object.assign(glow.shadow, { bias: -0.002, normalBias: 0.01 });
Object.assign(glow.shadow.camera, { near: 0.13, far: 14 });
const beams = new THREE.Group();
beams.position.copy(lamp.position);
glow.position.copy(lamp.position);
lighthouse.add(glow, beams);
const air = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  vertexShader: `varying vec3 vNormal, vView;
    varying float vFar;
    void main() {
      vec4 p = modelViewMatrix * vec4(position, 1.0);
      vNormal = normalMatrix * normal;
      vView = -p.xyz;
      vFar = uv.y;                                       // 灯からの遠さ（0〜1）
      gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: `varying vec3 vNormal, vView;
    varying float vFar;
    void main() {
      float thick = abs(dot(normalize(vNormal), normalize(vView)));   // 縁ほど薄い
      float away = clamp(vFar, 0.0, 1.0);
      float fade = exp(-away * 3.0) * (1.0 - away);      // 遠いほど暗い
      gl_FragColor = vec4(vec3(1.0, 0.72, 0.38) * 0.24 * thick * thick * fade, 1.0);
    }`,
});
for (const side of [1, -1]) {
  const tube = new THREE.CylinderGeometry(0.8, 0.1, 9, 64, 1, true).translate(0, 4.62, 0);
  put(beams, tube.rotateZ(side * Math.PI / 2), air, 0, 0, 0).castShadow = false;
}
renderer.shadowMap.autoUpdate = false;                   // 影を落とす物は動かないので、
renderer.shadowMap.needsUpdate = true;                   // 影の画像は、最初の1回だけ描く

// ---- 後処理：場面を描いた絵を、パスの列に順番に通す ----
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const film = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, film);
const bloom = new UnrealBloomPass(new Vector2(1, 1), 0.5, 0.6, 1);
// r160のぼかしは、すそが四角く切れる。r181からの重みに替える
bloom.separableBlurMaterials.forEach(({ defines, uniforms }, i) => {
  const reach = defines.KERNEL_RADIUS = [6, 10, 14, 18, 22][i];
  uniforms.gaussianCoefficients.value =
    Array.from({ length: reach }, (_, k) => Math.exp(-4.5 * (k / reach) ** 2));
});
// 見せる絵を選ぶパス。0は足し合わせた絵、1〜3は途中の絵、4は4つを並べた絵
const peek = new ShaderPass(new THREE.ShaderMaterial({
  uniforms: {
    tDiffuse: { value: null },                           // 前のパスの絵が入る
    bright: { value: bloom.renderTargetBright.texture },
    soft: { value: bloom.renderTargetsHorizontal[0].texture },
    stage: { value: 0 },
    grid: { value: wide ? new Vector2(4, 1) : new Vector2(2, 2) },
  },
  vertexShader: `varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }`,
  fragmentShader: `uniform sampler2D tDiffuse, bright, soft;
    uniform int stage;
    uniform vec2 grid;
    varying vec2 vUv;
    void main() {
      vec2 at = vUv;
      int shown = stage;
      if (stage == 4) {                                  // 画面を分け、絵の真ん中を切り出す
        vec2 cell = min(floor(vUv * grid), grid - 1.0);
        shown = int(mod(cell.x + (grid.y - 1.0 - cell.y) * grid.x + 1.0, 4.0));
        at = (vUv * grid - cell - 0.5) * vec2(grid.y / grid.x, 1.0) + 0.5;
      }
      vec4 blurred = texture2D(soft, at);
      vec3 sum = texture2D(tDiffuse, at).rgb, added = blurred.rgb * blurred.a, c = sum;
      if (shown == 1) c = sum - added;                   // 足した分を引くと、元の絵に戻る
      if (shown == 2) c = texture2D(bright, at).rgb;
      if (shown == 3) c = added;
      gl_FragColor = vec4(c, 1.0);
    }`,
}));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(bloom);
composer.addPass(peek);
composer.addPass(new OutputPass());
const fit = () => composer.setSize(innerWidth, innerHeight);
window.addEventListener('resize', fit);
fit();
draw = () => composer.render();

// ---- 並べた4つの絵の名前 ----
const names = document.createElement('div');
names.style.cssText = `position: fixed; inset: 0; pointer-events: none;
  display: grid; grid-template-columns: repeat(${wide ? 4 : 2}, 1fr); place-items: end center;
  font: 12px/1.6 system-ui, sans-serif; color: #1d2a30`;
const look = 'margin: 10px; padding: 0 8px; border-radius: 8px; background: #ffffffdb';
names.innerHTML = ['元の絵', '明るい所だけ', 'ぼかした絵', '足し合わせた絵']
  .map((text) => `<span style="${look}">${text}</span>`).join('');
document.body.append(names);

const params = { strength: 0.5, radius: 0.6, threshold: 1, stage: 0 };
listen(params, ({ strength, radius, threshold, stage }) => {
  Object.assign(bloom, { strength, radius, threshold });
  peek.uniforms.stage.value = stage;
  names.style.display = stage === 4 ? 'grid' : 'none';
});
onFrame.push((t) => {
  water.uniforms.time.value = t;
  beams.rotation.y = 0.35 + 0.4 * t;
});

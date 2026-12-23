// ---- 物を作る道具：なめらかな面・その場で描いた模様・日差しと影・空の映り込み ----
const lerp = THREE.MathUtils.lerp, smooth = THREE.MathUtils.smoothstep, clamp01 = (x) => THREE.MathUtils.clamp(x, 0, 1), V = (x, y, z) => new THREE.Vector3(x, y, z);
// 2つの数(u, v)から点を返す関数を、なめらかな面にする。点の後ろに2つ足すと、模様を貼る位置になる。skipがtrueを返す所は、くり抜く
function surface(nu, nv, point, skip = () => false) {
  const pos = [], uv = [], index = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const p = point(i / nu, j / nv);
    pos.push(p[0], p[1], p[2]); uv.push(p[3] ?? i / nu, p[4] ?? j / nv);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    if (skip((i + 0.5) / nu, (j + 0.5) / nv)) continue;
    const a = j * (nu + 1) + i, b = a + nu + 1;
    index.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
function addTo(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
function canvasTexture(w, h, draw, options = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return Object.assign(t, options);
}
const glossy = (values) => new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide, ...values });
const matte = (color, roughness = 0.7, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

// ---- 日差しと影、空からの光 ----
const sunLamp = new THREE.DirectionalLight(0xffffff, SUN_POWER);
sunLamp.castShadow = true; sunLamp.shadow.mapSize.set(2048, 2048);
scene.add(sunLamp, sunLamp.target);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
// 影を落とす範囲（中心からreach(m)まで）。狭いほど影が細かくなる。biasとnormalBiasは、面が自分の影で縞になるのを防ぐためのずらし
function shadowReach(reach, bias = -0.0012, normalBias = 0.05) {
  Object.assign(sunLamp.shadow, { bias, normalBias });
  Object.assign(sunLamp.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 80 });
}
function aimSun(target) {                                           // 影の範囲を、見せたい物の位置に合わせる
  sunLamp.target.position.copy(target); sunLamp.target.updateMatrixWorld();
  sunLamp.position.copy(target).addScaledVector(airUniforms.uSun.value, 40);
}
// 空の画像を、塗装や金属に映り込む環境に変える（下半分は海の色）
const envImage = LIGHT ? hdrTarget(256, 128) : hdrTarget(512, 256), pmrem = new THREE.PMREMGenerator(renderer);
const envPass = makePass(AIR_GLSL + `
  uniform sampler2D tPano; uniform float uSunPower; in vec2 vUv; out vec4 o;
  void main() {
    float a = (vUv.x - 0.5) * TAU, e = (vUv.y - 0.5) * PI; vec3 d = vec3(cos(a) * cos(e), sin(e), sin(a) * cos(e));
    vec3 up = textureLod(tPano, skyUv(vec3(d.x, abs(d.y), d.z)), 2.0).rgb * uSunPower;
    vec3 sea = textureLod(tPano, vec2(0.5, 0.55), 8.0).rgb * uSunPower * vec3(0.07, 0.17, 0.21);
    o = vec4(d.y > 0.0 ? up : mix(sea, up, 0.02 + 0.98 * pow(1.0 + d.y, 5.0)), 1.0);
  }`, { tPano: { value: pano.texture }, uSunPower: { value: SUN_POWER } });
let environment = null;
function updateEnvironment() {
  drawPass(envPass, envImage);
  environment = pmrem.fromEquirectangular(envImage.texture, environment);   // 2回目からは、同じ画像に描き直す
  scene.environment = environment.texture;
}

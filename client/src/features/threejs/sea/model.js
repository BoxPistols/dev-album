// ---- 日差しと影、空の映り込み ----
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

// ---- 組み立て：機体の作り込みを、箱と円柱 → 断面をつないだ形 → 塗装と映り込み の順に見る ----
const params = {
  sun: 34, azimuth: 40, cover: 0.42, haze: 1, wind: 7, fetch: 60, swell: 0.8,
  pitch: 0, roll: 0, yaw: 0, power: 60, step: 2,
};
// 箱と円柱だけの機体
const blocks = new THREE.Group();
scene.add(blocks);
const pale = matte(0xe2e5e2, 0.75);
const teal = matte(0x0b7f86, 0.75);
const body = new THREE.CylinderGeometry(0.62, 0.3, 7.2, 16).rotateX(Math.PI / 2); // 円柱を寝かせて、機首の方へ向ける
const nose = new THREE.ConeGeometry(0.6, 0.9, 16).rotateX(Math.PI / 2);
const glass = new THREE.SphereGeometry(0.5, 16, 12).scale(0.85, 0.9, 1.8);
addTo(blocks, body, pale, 0, 0, -0.5);
addTo(blocks, nose, teal, 0, 0, 3.5);
addTo(blocks, glass, matte(0x27343c, 0.75), 0, 0.5, 0);
addTo(blocks, new THREE.BoxGeometry(9.8, 0.16, 1.5), pale, 0, -0.25, 0.4); // 主翼
addTo(blocks, new THREE.BoxGeometry(3.5, 0.1, 0.8), teal, 0, 0.2, -3.7); // 水平尾翼
addTo(blocks, new THREE.BoxGeometry(0.1, 1.3, 0.9), teal, 0, 0.8, -3.7); // 垂直尾翼

// 形だけを見る段階では、すべての部品を同じ灰色の素材に差し替える
const clay = matte(0xb9beba, 0.7);
clay.side = THREE.DoubleSide;
const finished = new Map();
plane.traverse((o) => {
  if (o.isMesh) finished.set(o, o.material);
});
listen(params, (p) => {
  setWeather(p);
  sunLamp.color.copy(seaUniforms.uSunColor.value).multiplyScalar(1 / SUN_POWER);
  blocks.visible = p.step === 0;
  plane.visible = p.step > 0;
  canopy.visible = p.step === 2;
  finished.forEach((material, mesh) => {
    mesh.material = p.step === 1 && mesh !== blurDisc ? clay : material;
  });
});
shadowReach(6.5);
makeWater();
sunLamp.intensity = SUN_POWER;
Object.assign(view, { minR: 5, maxR: 60, maxPhi: 2.4, target: V(0, 70, 0), drift: 0.12 });
setView({ r: 13, theta: 0.75, phi: 1.32 });
canvas.setAttribute('aria-label', '3Dの飛行機。矢印キーで視点を回し、プラスとマイナスのキーで近づく・離れる');

// 姿勢。値は、機首上げ・右への傾き・右への向きが正
const now = { pitch: 0, roll: 0, yaw: 0, power: 0.6 };
onFrame.push((t, dt, real) => {
  updateSea(t, dt);
  if (skyChanged) {
    updateEnvironment();
    skyChanged = false;
  }
  // 目標の姿勢まで遠いほど、舵を大きく切る
  const left = (key) => (params[key] * Math.PI) / 180 - now[key];
  const rudder = (key) => THREE.MathUtils.clamp(left(key) * 2.2, -1, 1);
  poseControls({ pitch: rudder('pitch'), roll: rudder('roll'), yaw: -rudder('yaw') }, now.power, dt);
  const near = 1 - Math.exp(-real * 5); // 0.2秒で、残りの差の約63％を縮める
  for (const key of ['pitch', 'roll', 'yaw']) now[key] += left(key) * near;
  now.power += (params.power / 100 - now.power) * near;
  for (const craft of [plane, blocks]) {
    craft.position.copy(view.target);
    craft.rotation.set(-now.pitch, -now.yaw, now.roll, 'YXZ');
    craft.updateMatrixWorld();
  }
  aimSun(plane.position);
  renderer.shadowMap.needsUpdate = true;
  placeCamera(real);
  updateBackdrop();
});

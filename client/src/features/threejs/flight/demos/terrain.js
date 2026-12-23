// ---- 組み立て：地形の作り方を、山の形 → 谷と尾根 → 色と植生 → 影とかすみ の順に見る ----
const params = {
  sun: 30, azimuth: 60, cover: 0.15, haze: 0.6, wind: 6, fetch: 60, swell: 0.7,
  step: 3, peak: 1, gully: 1, detail: 1,
};
let shapeOld = true; // 山の形を、作り直す必要があるか
let lightOld = true; // 山の影を、描き直す必要があるか
listen(params, (p) => {
  if (setWeather(p)) lightOld = true;
  const shape = { uPeak: p.peak, uDetail: p.detail, uGully: p.step === 0 ? 0 : p.gully };
  for (const key in shape) {
    if (landUniforms[key].value === shape[key]) continue;
    landUniforms[key].value = shape[key];
    shapeOld = true;
  }
  landUniforms.uPaint.value = p.step >= 2 ? 1 : 0;
  landUniforms.uAir.value = p.step >= 3 ? 1 : 0;
});
makeWater(SHORE_GLSL, landUniforms, 140000);
camera.near = 1.5;
camera.far = 200000;
camera.updateProjectionMatrix();
Object.assign(view, { minR: 900, maxR: 9000, maxPhi: 1.5, target: V(200, 260, -100), drift: 0.05 });
setView({ r: 4300, theta: 2.35, phi: 1.24 });
canvas.setAttribute('aria-label', '3Dの島。矢印キーで視点を回し、プラスとマイナスのキーで近づく・離れる');
// 山に近づいた所では、カメラと目の前の地面の間が120mほど空くまで、カメラを持ち上げる
function stayAbove() {
  const { x, y, z } = camera.position;
  const to = view.target;
  let lift = 0;
  for (const t of [0, 0.1, 0.2]) { // カメラの真下と、目標までの距離の1割・2割の所
    const ground = Math.max(0, groundAt(lerp(x, to.x, t), lerp(z, to.z, t)));
    const short = ground + 120 * (1 - t) - lerp(y, to.y, t); // 視線の高さが、何m足りないか
    lift = Math.max(lift, short / (1 - t)); // 目標は動かないので、視線はカメラの1-t倍だけ上がる
  }
  camera.position.y += lift;
  camera.lookAt(to);
  camera.updateMatrixWorld();
}
onFrame.push((t, dt, real) => {
  updateSea(t, dt);
  if (shapeOld) { buildLand(); readGround(); }
  if (shapeOld || lightOld) lightLand();
  shapeOld = lightOld = skyChanged = false;
  placeCamera(real);
  stayAbove();
  updateLand();
  updateBackdrop();
});

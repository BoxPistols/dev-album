// ---- 組み立て：毎フレーム「空 → 波 → 船 → 映り込み → 画面」の順に描く ----
const params = { sun: 38, azimuth: 60, cover: 0.25, haze: 1, wind: 9, fetch: 90, swell: 1.6, speed: 3.6 };
listen(params, (p) => {
  setWeather(p);
  sunLamp.color.copy(seaUniforms.uSunColor.value).multiplyScalar(1 / SUN_POWER);
  sunLamp.intensity = SUN_POWER * Math.min(1, Math.max(0.15, 2.0 - 1.85 * p.cover));   // 厚い雲の下では、日差しが弱い
  motion.speed = p.speed;
});
makeWater(BOAT_GLSL, boatUniforms);
setView({ r: 30, theta: 2.4, phi: 1.46 });

onFrame.push((t, dt, real) => {
  updateSea(t, dt);
  if (skyChanged) { updateEnvironment(); skyChanged = false; }
  updateBoat(dt);
  view.target.set(motion.x, motion.y * 0.5 + 5, motion.z);
  placeCamera(real);
  // 近づくほど、船体と水面の方を向く。カメラの高さは変えない
  camera.lookAt(motion.x, motion.y * 0.5 + Math.min(5, eased.r * 0.17), motion.z);
  camera.updateMatrixWorld();
  drawMirror();
  updateBackdrop();
});

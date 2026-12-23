// ---- 組み立て：空を見回す ----
const params = { sun: 12, azimuth: 60, haze: 1, cover: 0.45, again: true };
listen(params, (p) => {
  airUniforms.uAgain.value = p.again ? 1 : 0;
  cloudUniforms.uCover.value = p.cover;
  if (airUniforms.uHaze.value !== p.haze) setHaze(p.haze);
  setSun(p.sun, p.azimuth);
});
camera.fov = 62;
camera.updateProjectionMatrix();
// 注視点のすぐ近くを回ると、その場で見回す動きになる
setView({ r: 1, minR: 1, maxR: 1, theta: 4.0, phi: 1.74, maxPhi: 2.3, drift: 0 });
view.target.set(0, 12, 0);
canvas.setAttribute('aria-label', '計算で描いた空。矢印キーで見回せます');

onFrame.push((t, dt, real) => {
  updateSky(t);
  placeCamera(real);
  updateBackdrop();
});

// ---- 組み立て：同じ海に、仕上げの処理をかけたり外したりする ----
const params = { sun: 5, ev: 0, tone: true, bloom: true, auto: true };
listen(params, (p) => {
  setWeather({ sun: p.sun, azimuth: 60, cover: 0.3, haze: 1.2, wind: 7.5 });
  finalPass.uniforms.uTone.value = p.tone ? 1 : 0;         // 明るさを画面の範囲に収める変換
  finalPass.uniforms.uBloom.value = p.bloom ? 0.05 : 0;    // にじみ
  adaptPass.uniforms.uAuto.value = p.auto ? 1 : 0;         // 自動露出
  finalPass.uniforms.uExposure.value = 2 ** p.ev;          // 露出の補正（1段で2倍）
});
makeWater();
setView({ r: 24, theta: 3.72, phi: 1.46, maxPhi: 1.5, minR: 5, maxR: 160, drift: 0 });
view.target.set(0, 3.4, 0);

onFrame.push((t, dt, real) => {
  updateSea(t, dt);
  placeCamera(real);
  updateBackdrop();
});

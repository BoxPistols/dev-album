// ---- 組み立て：海面の光を、1つずつ足したり外したりする ----
const params = { sun: 15, wind: 13, sky: true, rough: true, glint: true, through: true, foam: true };
listen(params, (p) => {
  setWeather({ sun: p.sun, azimuth: 60, cover: 0.22, wind: p.wind });
  const on = (value) => (value ? 1 : 0);
  seaUniforms.uMirror.value = on(p.sky);       // 空の映り込み
  seaUniforms.uRough.value = on(p.rough);      // 画素より細かい波のばらつき
  seaUniforms.uGlint.value = on(p.glint);      // 太陽の反射
  seaUniforms.uThrough.value = on(p.through);  // 波を透ける光
  seaUniforms.uFoam.value = on(p.foam);        // 泡
});
makeWater();
setView({ r: 25, theta: 3.5, phi: 1.39, maxPhi: 1.5, minR: 5, maxR: 160, drift: 0 });
view.target.set(0, 1.2, 0);

onFrame.push((t, dt, real) => {
  updateSea(t, dt);
  placeCamera(real);
  updateBackdrop();
});

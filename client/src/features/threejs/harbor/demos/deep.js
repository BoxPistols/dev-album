// ---- 組み立て：海の中から、海底と水面を見る ----
// 岩：位置（x・z）と大きさ
[
  [-2.6, -4.6, 0.95], [-1.4, -6.4, 0.6], [3.9, -7.2, 1.25], [5.2, -5.4, 0.55], [0.6, -10.5, 0.8]
].forEach((r) => putRock(...r));
// 消波ブロック：位置（x・z）と、積み上げる高さ
[
  [-6.6, -7.6, 0], [-8.7, -8.6, 0.1], [-7.2, -9.8, 0.05],
  [-7.5, -8.7, 1.25], [-9.9, -10.6, 0], [-5.6, -9.4, -0.3]
].forEach(([x, z, up]) => putBlock(x, groundY(x, z) + 0.75 + up, z, 1.25));
scene.add(sand, new THREE.Mesh(mergeSolids(), solid));
// 海草：葉の数と、草地ごとの中心（x・z）と半径
scene.add(seagrass(LIGHT ? 4200 : 9000, [
  [2.6, -4.7, 1.5], [6.5, -9.5, 3.2], [-3.9, -7.6, 1.6],
  [0.2, -8.6, 1.5], [2.6, -4.7, 1.5], [10, -15, 5]
]));
scene.add(fishSchool(LIGHT ? 140 : 360, {
  center: [0.4, -5.7, -3.4], radius: 2.5, size: 0.36, speed: 0.6
}), marineSnow(LIGHT ? 500 : 1400));
scene.remove(backdrop);

const params = { sun: 34, murk: 5, caustic: true, shaft: true, absorb: true };
listen(params, (p) => {
  setWeather({ sun: p.sun, azimuth: 262, cover: 0.2, wind: 5, fetch: 40, swell: 0.4 });
  view.floor = -FOCUS;                     // カメラの高さの下限を、水面の上から海底まで下げる
  lightTheDeep();
  deepUniforms.uMurk.value = p.murk / 100;
  deepUniforms.uCaustic.value = p.caustic ? 1 : 0;
  deepUniforms.uShaft.value = p.shaft ? 1 : 0;
  deepUniforms.uAbsorbOn.value = p.absorb ? 1 : 0;
});
camera.fov = 62; camera.near = 0.1; camera.updateProjectionMatrix();
setView({
  r: 3, theta: 0, phi: 1.83, minR: 1, maxR: 5, minPhi: 0.9, maxPhi: 2.0, drift: 0.004
});
view.target.set(0, -6.9, -2);

onFrame.push((t, dt, real) => {
  updateSea(t, dt);
  updateCaustics();
  placeCamera(real);
  camera.position.y = Math.max(            // 海底より下へは行かせない
    camera.position.y, groundY(camera.position.x, camera.position.z) + 0.5
  );
  camera.updateMatrixWorld();
  updateBackdrop();
});

// ---- 組み立て：海底は「水面と水中の表現」と同じ景色。魚と粒は、多めに作っておく ----
// 岩は[x, z, 大きさ]、ブロックは[x, z, 持ち上げる高さ]、草地は[中心のx, 中心のz, 半径]の順
const ROCKS = [[-2.6, -4.6, 0.95], [-1.4, -6.4, 0.6], [3.9, -7.2, 1.25], [5.2, -5.4, 0.55],
  [0.6, -10.5, 0.8]];
const BLOCKS = [[-6.6, -7.6, 0], [-8.7, -8.6, 0.1], [-7.2, -9.8, 0.05], [-7.5, -8.7, 1.25],
  [-9.9, -10.6, 0], [-5.6, -9.4, -0.3]];
// 手前の草地は2回書いて、葉を2倍に増やす
const MEADOWS = [[2.6, -4.7, 1.5], [6.5, -9.5, 3.2], [-3.9, -7.6, 1.6], [0.2, -8.6, 1.5],
  [2.6, -4.7, 1.5], [10, -15, 5]];
ROCKS.forEach((rock) => putRock(...rock));
BLOCKS.forEach(([x, z, up]) => putBlock(x, groundY(x, z) + 0.75 + up, z, 1.25));
const home = { center: [0.4, -6, -3], radius: 2.5, size: 0.26, speed: 0.6 };
const school = fishSchool(1200, home), flakes = marineSnow(8000);
scene.add(sand, new THREE.Mesh(mergeSolids(), solid), seagrass(LIGHT ? 4200 : 9000, MEADOWS));
scene.add(school, flakes);
scene.remove(backdrop);
setWeather({ sun: 34, azimuth: 262, cover: 0.3, wind: 5, fetch: 40, swell: 0.4 });
view.floor = -FOCUS;                   // カメラの高さの下限を、海底まで下げる
lightTheDeep();

// ---- 操作：描く数と、泳ぐ速さ。どれを動かしても、形は作り直さない ----
const swim = { value: 9 };             // 群れだけの時計（秒）。群れが手前へ回る所から始める
school.material.uniforms.uTime = swim;
const params = { fish: 600, snow: 4000, speed: 60 };
listen(params, (p) => {
  school.geometry.instanceCount = p.fish;
  flakes.geometry.setDrawRange(0, p.snow);
});

camera.fov = 50; camera.near = 0.1; camera.updateProjectionMatrix();
// 太陽を左に見る向きから始める。太陽のほうを向くと、群れは逆光で暗くなる
setView({ r: 4, theta: -1.4, phi: 1.74, minR: 2.6, maxR: 5, maxPhi: 2.0, drift: 0.004 });
view.target.set(0.3, -5.7, -2.6);
onFrame.push((t, dt, real) => {
  swim.value += dt * params.speed / 60;      // 60cm/秒のとき、時計は1秒に1秒進む
  updateSea(t, dt);
  updateCaustics();
  placeCamera(real);
  const bottom = groundY(camera.position.x, camera.position.z) + 0.5;
  camera.position.y = Math.max(camera.position.y, bottom);   // 海底より下へは行かせない
  camera.updateMatrixWorld();
  updateBackdrop();
});

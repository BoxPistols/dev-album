// ---- 台座に載せた浮き玉（漁の網を浮かせる玉）を、材質だけ変えて並べる ----
moving = false;                                  // 物が動かないので、止まっている間に描き重ねる
const params = { angle: 0 };                     // 主役の照明を、台のまわりに回す角度（度）

const color = 0x2f9a93;
const FINISHES = [
  ['Basic', '光の計算なし', new THREE.MeshBasicMaterial({ color })],
  ['Lambert', 'つや消し', new THREE.MeshLambertMaterial({ color })],
  ['Phong', '照明のつや', new THREE.MeshPhongMaterial({ color, specular: 0x444444 })],
  ['Standard', '周りが映り込む', new THREE.MeshStandardMaterial({ color, roughness: 0.3 })],
  ['Physical', '透明な塗膜', new THREE.MeshPhysicalMaterial({
    color, roughness: 0.8,                                       // 下の面は、つや消し
    clearcoat: 1, clearcoatRoughness: 0.03,                      // 上に重ねる塗膜は、なめらか
  })],
  ['Physical', 'ガラス', new THREE.MeshPhysicalMaterial({
    roughness: 0, transmission: 1, ior: 1.5, thickness: 0.7,
    side: THREE.DoubleSide,                                      // 玉の奥の面も見せる
    attenuationColor: 0xa8e6dc, attenuationDistance: 1.6,        // 厚みを通る間に付く色
  })],
];

// 玉の曲面と、台座の角の両方で、材質の違いを見る
const PARTS = [                                  // 形と、置く高さ
  [drum(0.3, 0.33, 0.1, 0.025), 0.05],
  [drum(0.1, 0.17, 0.22, 0.02), 0.2],
  [drum(0.24, 0.12, 0.09, 0.025), 0.33],
  [new THREE.SphereGeometry(0.44, 128, 64), 0.79],
];
document.head.appendChild(document.createElement('style')).textContent = `
  .tag { position: fixed; left: 0; top: 0; padding: 3px 7px; border-radius: 8px;
    background: #fffc; color: #1f2a2e; font: 12px/1.5 system-ui, sans-serif;
    text-align: center; white-space: nowrap; pointer-events: none }`;
const items = FINISHES.map(([name, note, material]) => {
  const item = new THREE.Group(), tag = document.createElement('div');
  PARTS.forEach(([shape, y], i) => {             // ガラスは光を通すので、影は台座だけが落とす
    put(item, shape, material, 0, y, 0).castShadow = i === 0 || !material.transmission;
  });
  scene.add(item);
  document.body.append(tag);
  tag.className = 'tag';
  tag.innerHTML = `<b>${name}</b><br>${note}`;
  return { item, tag };
});
// ガラスの後ろに、赤いまっすぐな杭を立てる。ガラスを通した所だけ、曲がって見える
const red = new MeshStandardMaterial({ color: 0xd8391f, roughness: 0.35 });
const pile = put(scene, drum(0.04, 0.04, 1.45, 0.015), red, 0, 0, 0);

// 前後の2列に並べる。横長の画面では、半分ずらして、後ろの玉を前の玉の間に見せる
camera.fov = 20;
camera.updateProjectionMatrix();
function arrange() {
  const tall = camera.aspect < 1.2;
  const fit = (tall ? 0.8 : 1.65) / camera.aspect;  // 1を超えたら、幅が足りない分だけ離れる
  items.forEach(({ item }, i) => {
    const front = i < 3 ? -1 : 1, column = i % 3 - 1;
    if (tall) item.position.set(column * 1.1, 0, front * 1.55);
    else item.position.set(column * 1.28 - front * 0.32, 0, front * 0.8);
  });
  const [right, back] = tall ? [0, 0.6] : [0.06, 1.1];   // 杭が、玉を通すと弓なりに見える所
  pile.position.copy(items[5].item.position).add(new Vector3(right, 0.725, -back));
  Object.assign(view, tall ? { r: 13.8, phi: 0.95 } : { r: 8.4, phi: 1.2 }, { theta: 0 });
  view.r *= Math.max(1, fit);
  view.target.set(0, tall ? 0.46 : 0.53, 0);
  placeCamera();
  redraw();
}
arrange();
window.addEventListener('resize', arrange);

const panel = LAMPS[0].panel, start = panel.position.clone(), UP = new Vector3(0, 1, 0);
listen(params, ({ angle }) => {
  panel.position.copy(start).applyAxisAngle(UP, angle * Math.PI / 180);
  panel.lookAt(0, 0, 0);
  panel.updateMatrixWorld();
  relight();                                     // 明るさと映り込みを、新しい向きで計算し直す
});
const at = new Vector3();
onFrame.push(() => {                             // 名前は、後ろの列では玉の上、前の列では足もと
  items.forEach(({ item, tag }, i) => {
    const above = i < 3, { x, z } = item.position;
    at.set(x, above ? 1.3 : 0, above ? z : z + 0.4).project(camera);
    const left = (at.x + 1) / 2 * innerWidth, top = (1 - at.y) / 2 * innerHeight;
    tag.style.transform = `translate(-50%, ${above ? 'calc(-100% - 6px)' : '6px'})`;
    tag.style.left = `${left}px`;
    tag.style.top = `${top}px`;
  });
});

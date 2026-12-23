// ---- 粗さと金属らしさを変えた球を、階段の形の台に並べる ----
moving = false;                                  // 物が動かないので、止まっている間に描き重ねる
const params = { tint: 0, mirror: true };        // 色の番号・映り込みの有無
const TINTS = [0xd8a648, 0xb02a20, 0xf1ece2];    // 真ちゅう・赤い塗料・白い漆喰
const ROUGHNESS = [0, 0.2, 0.4, 0.6, 0.8, 1], METALNESS = [0, 0.5, 1];

// 形は1つだけ作って、すべての球で使い回す。違うのは材質だけ
const RADIUS = 0.42, ball = new THREE.SphereGeometry(RADIUS, 96, 48);
const balls = METALNESS.flatMap((metalness, m) => ROUGHNESS.map((roughness, r) => {
  const material = new MeshStandardMaterial({ roughness, metalness });
  return Object.assign(put(scene, ball, material, 0, 0, 0), { r, m });
}));

// 階段の形の台：横から見た形を描き、横へ押し出す。段の角は少し丸める。1段の奥行きは1
const stand = put(scene, new THREE.BufferGeometry(), new MeshStandardMaterial({
  color: 0x6f7d83, ...plaster, normalScale: relief(0.5),
}), 0, 0, 0);
function stairs(rows, rise, width) {
  const side = new THREE.Shape([new Vector2(0, 0)]), round = 0.05;
  for (let i = 0; i < rows; i++) {
    const y = (i + 1) * rise;
    side.lineTo(i, y - round);
    side.quadraticCurveTo(i, y, i + round, y);
    side.lineTo(i + 1, y);
  }
  side.lineTo(rows, 0);
  const shape = new THREE.ExtrudeGeometry(side, { depth: width, bevelEnabled: false });
  return shape.rotateY(Math.PI / 2).translate(-width / 2, 0, rows / 2);
}

// ---- 並べ方：横長の画面では粗さを、縦長の画面では金属らしさを横に並べる ----
const onStand = new Vector3();
let narrow = false, rise = 0.6;
function at(across, along, up) {                 // 左から何番目・手前から何段目・段からの高さ
  const [right, back] = narrow ? [2, 5] : [5, 2];                   // 右の端と、奥の端の番号
  return onStand.set(across - right / 2, (along + 1) * rise + up, back / 2 - along);
}
camera.fov = 20;
camera.updateProjectionMatrix();
function arrange() {
  narrow = camera.aspect < 1.2;
  const fit = (narrow ? 0.7 : 1.8) / camera.aspect;  // 1を超えたら、幅が足りない分だけ離れる
  rise = narrow ? 0.45 : 0.6;
  stand.geometry.dispose();
  stand.geometry = narrow ? stairs(6, rise, 3.1) : stairs(3, rise, 6.1);
  for (const { position, r, m } of balls) {
    position.copy(narrow ? at(m, r, RADIUS) : at(r, m, RADIUS));
  }
  Object.assign(view, { r: (narrow ? 18.4 : 12.2) * Math.max(1, fit), phi: 1.2, theta: 0 });
  view.target.set(-0.1, narrow ? 1.36 : 1.08, 0);
  placeCamera();
  redraw();
}
arrange();
window.addEventListener('resize', arrange);

// ---- 軸の名前と値のラベル ----
document.head.appendChild(document.createElement('style')).textContent = `
  .tag { position: fixed; left: 0; top: 0; padding: 1px 8px; border-radius: 8px;
    background: #fffc; color: #1f2a2e; font: 12px/1.6 system-ui, sans-serif;
    white-space: nowrap; pointer-events: none }`;
const tags = [['<b>粗さ</b> roughness', ROUGHNESS], ['<b>金属らしさ</b> metalness', METALNESS]]
  .flatMap(([name, values], axis) => [...values, name].map((text, i) => {
    const el = document.body.appendChild(document.createElement('div'));
    el.className = 'tag';
    el.innerHTML = text;
    return { el, axis, i, last: values.length };
  }));
onFrame.push(() => {
  for (const { el, axis, i, last } of tags) {    // 横に並ぶ値は台の前、段ごとの値は台の左に置く
    const name = i === last, sideways = axis === (narrow ? 1 : 0);
    const spot = sideways ? at(name ? (last - 1) / 2 : i, name ? -0.98 : -0.52, 0)
      : at(name ? -0.2 : -0.85, name ? last - 1 : i, name ? RADIUS + 0.62 : RADIUS);
    const { x, y } = spot.project(camera);
    const left = (x + 1) / 2 * innerWidth, top = (1 - y) / 2 * innerHeight;
    el.style.transform = `translate(-50%, -50%) translate(${left}px, ${top}px)`;
  }
});

listen(params, ({ tint, mirror: shown }) => {
  for (const { material } of balls) material.color.set(TINTS[tint]);
  scene.environment = shown ? mirror.texture : null;
  redraw();
});

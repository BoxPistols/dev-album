// ---- 灯台を部品にばらす：積んである順に間を広げ、見晴らし台から上は、隣へ下ろす ----
moving = false;                                  // 物が動かないので、止まっている間に描き重ねる
const params = { apart: 100, byShape: false };   // ばらす量（％）・形の種類で色分けするか

// 形の種類ごとの、名前と色。形（geometry）は、自分の種類をtypeに持っている
const KINDS = {
  LatheGeometry: { name: '回転体', color: '#b85c38' },
  CylinderGeometry: { name: '円柱', color: '#2f7f86' },
  TorusGeometry: { name: '輪', color: '#d9a441' },
  SphereGeometry: { name: '球', color: '#eae3d5' },
  BoxGeometry: { name: '箱', color: '#5b676c' },
};
for (const kind of Object.values(KINDS)) {
  kind.material = new MeshStandardMaterial({ color: kind.color, roughness: 0.5 });
}
const meshes = [];
lighthouse.traverse((part) => {
  if (!part.isMesh) return;
  part.userData = { paint: part.material, kind: KINDS[part.geometry.type] };
  meshes.push(part);
});

// ---- ばらした後の置き場所 ----
// 部品は、model.jsで置いた順（下から上）に並んでいる。23番から後ろは、塔の壁に付く扉と窓
const parts = lighthouse.children, stack = parts.slice(0, 23), onWall = parts.slice(23);
const size = new THREE.Box3();
for (const part of stack) {
  const { min, max } = size.setFromObject(part), { y } = part.position;
  Object.assign(part.userData, { home: y, lift: y - min.y, tall: max.y - min.y });
}
for (const spin of onWall) {                     // 扉と窓は、付いている段と一緒に動かす
  const wall = spin.children[0], step = Math.floor((wall.position.y - FOOT) / STEP);
  spin.userData = { wall, floor: stack[3 + step], out: wall.position.z };
}
function pile(list, x, height) {                 // 全体がheightの高さになる間隔で、下から積む
  const solid = list.reduce((sum, { userData }) => sum + userData.tall, 0);
  let top = 0;
  for (const { userData } of list) {
    userData.goal = { x, y: top + userData.lift };
    top += userData.tall + (height - solid) / (list.length - 1);
  }
}

// ---- 名前のラベル：部品の番号・名前・そろえる列。最後がtrueなら、狭い画面では省く ----
document.head.appendChild(document.createElement('style')).textContent = `
  .tag { position: fixed; left: 0; top: 0; padding: 1px 10px; border-radius: 8px;
    background: #fffc; color: #1f2a2e; font: 12px/1.6 system-ui, sans-serif;
    white-space: nowrap; pointer-events: none }
  .tag span { margin-left: 6px }
  .tag i { display: none; width: 9px; height: 9px; margin-right: 3px;
    outline: 1px solid #1f2a2e66 }
  .by-shape .tag i { display: inline-block }
  .tag hr { position: absolute; top: 50%; height: 1px; margin: 0; border: 0;
    background: #1f2a2e99 }`;
const LEFT = -3.15, MIDDLE = -0.45, RIGHT = 2.6;
const tags = [
  [0, '台座', LEFT], [1, '石の土台', LEFT, true], [5, '塔', LEFT],
  [23, '扉', MIDDLE], [26, '窓', MIDDLE],
  [8, '見晴らし台', RIGHT, true], [10, '手すり', RIGHT], [12, '手すりの柱', RIGHT, true],
  [14, 'ガラス', RIGHT], [15, '窓枠の柱', RIGHT], [18, '明かり', RIGHT], [20, '屋根', RIGHT],
  [21, '玉', RIGHT, true], [22, '針', RIGHT],
].map(([index, name, column, extra]) => {
  const part = parts[index], kinds = new Set(), el = document.createElement('div');
  part.traverse(({ userData: { kind } }) => { if (kind) kinds.add(kind); });
  const shapes = [...kinds].map(
    (kind) => `<span><i style="background:${kind.color}"></i>${kind.name}</span>`
  );
  el.className = 'tag';
  el.innerHTML = `<b>${name}</b>${shapes.join('')}${part.count ? ` ×${part.count}` : ''}<hr>`;
  document.body.append(el);
  return { el, line: el.lastChild, part, column, extra, at: new Vector3(), half: 0 };
});

function place() {
  const t = params.apart / 100, aside = ramp(0, 0.6, t), spread = ramp(0.3, 1, t);
  for (const { position, userData: { home, goal } } of stack) {
    position.x = goal.x * aside;                 // 先に横へ動かし、続けて上下の間を広げる
    position.y = home + (goal.y - home) * spread;
  }
  for (const { position, userData: { wall, floor, out } } of onWall) {
    position.set(floor.position.x, floor.position.y - floor.userData.home, 0);
    wall.position.z = out + 0.5 * spread;
  }
  for (const tag of tags) {                      // ラベルが指す所を、部品の中心と幅から決める
    size.setFromObject(tag.part).getCenter(tag.at);
    tag.half = (size.max.x - size.min.x) / 2;
    tag.el.style.opacity = ramp(0.6, 0.95, t);
  }
  redraw();
}

// 横に広い画面では2つの山に、狭い画面では1つの山に積む
camera.fov = 26;
camera.updateProjectionMatrix();
let narrow = false;
function arrange() {
  narrow = camera.aspect < 1.2 || innerWidth < 780;
  const fit = (narrow ? 0.7 : 1.8) / camera.aspect;  // 1を超えたら、幅が足りない分だけ離れる
  pile(stack, -1.15, 6.9);
  if (!narrow) { pile(stack.slice(0, 8), -1.45, 3.9); pile(stack.slice(8), 1.75, 3.9); }
  for (const { el, extra } of tags) el.hidden = narrow && extra;
  Object.assign(view, { r: (narrow ? 17 : 10.8) * Math.max(1, fit), theta: 0.12, phi: 1.42 });
  view.target.set(0, narrow ? 3.4 : 1.9, 0);
  placeCamera();
  place();
}
window.addEventListener('resize', arrange);
listen(params, ({ byShape }) => {
  for (const mesh of meshes) {
    mesh.material = byShape ? mesh.userData.kind.material : mesh.userData.paint;
  }
  document.body.classList.toggle('by-shape', byShape);
  place();
});
arrange();

const point = new Vector3(), right = new Vector3();
const toScreen = (x, y, z) => {                  // 場面の中の点が、画面のどこに写るか（px）
  point.set(x, y, z).project(camera);
  return [(point.x + 1) / 2 * innerWidth, (1 - point.y) / 2 * innerHeight];
};
onFrame.push(() => {                             // ラベルを列にそろえ、部品の縁まで線を引く
  right.setFromMatrixColumn(camera.matrixWorld, 0);
  for (const { el, line, at, half, column } of tags) {
    // 右に置くラベルは、部品の右端より左へは入れない
    const start = column === LEFT && !narrow ? LEFT
      : Math.max(narrow ? 0.2 : column, at.x + half + 0.1);
    // 列の位置は、どのラベルも同じ高さで測る。高さごとに測ると、遠近の分だけ列がゆがむ
    const [end] = toScreen(start, view.target.y, 0), [center, y] = toScreen(...at);
    const side = end < center ? -1 : 1;
    const [edge] = toScreen(...point.copy(right).multiplyScalar(side * half).add(at));
    el.style.transform = `translate(${end}px, ${y}px) translate(${side < 0 ? -100 : 0}%, -50%)`;
    line.style = `width: ${Math.abs(end - edge)}px; ${side < 0 ? 'left' : 'right'}: 100%`;
  }
});

// ---- 部品の一覧：上にある物から順に。高さ（下と上）、半径（下と上）、説明 ----
moving = false;                                          // 値や視点が変わったときだけ、描き直す
const PARTS = [
  ['屋根', [RAIL + 0.545, RAIL + 1], [0.42, 0.07],
    '雨と風から灯を守ります。先の細い棒は、雷を地面へ逃がす避雷針です。'],
  ['灯室', [RAIL, RAIL + 0.545], [0.37, 0.37],
    '灯を収めた、ガラス張りの部屋です。夜は、船に港の場所を知らせます。'],
  ['見晴らし台', [DECK, RAIL + 0.28], [0.64, 0.64],
    '灯室を囲む通路です。ガラスを外からふくときに、ここに立ちます。'],
  ['塔', [FOOT, DECK - 0.02], [0.74, 0.43],
    '灯を高い所へ持ち上げます。高いほど、遠くの船から見えます。'],
  ['扉', [FOOT, FOOT + 0.72], [0.2, 0.2],
    '灯台守の出入り口です。中の階段を上ると、灯室に着きます。'],
  ['土台', [0.14, FOOT], [1.2, 1.2],
    '石を2段に積んだ足もとです。塔の重さを、広い面で受けます。'],
  ['台座', [0, 0.14], [1.58, 1.58], '模型を飾るための、木の円盤です。'],
].map(([name, y, r, note]) => ({ name, y, r, note, materials: [] }));
const [ROOF, LANTERN, GALLERY, TOWER, ENTRY] = PARTS;

// ---- 当たりを調べる形：部品ごとに、見えない円柱を1つ置く ----
const cage = new THREE.LineBasicMaterial({ color: 0x063f3b });
const shapes = PARTS.map((part) => {
  const [low, high] = part.y, [bottom, top] = part.r;
  const form = part === ENTRY ? box(0.42, high - low, 0.12)
    : new THREE.CylinderGeometry(top, bottom, high - low, 24);
  const shape = new THREE.Mesh(form, new THREE.MeshBasicMaterial({
    color: 0x12b5a6, transparent: true, opacity: 0.22, depthWrite: false,
  }));
  shape.visible = false;                                 // 描かないだけで、光線は当たる
  shape.userData.part = part;
  shape.add(new THREE.LineSegments(new THREE.EdgesGeometry(form, 1), cage));
  if (part === ENTRY) door.add(shape);
  else lighthouse.add(shape);
  shape.position.y = part === ENTRY ? 0.09 : (low + high) / 2;
  part.shape = shape;
  return shape;
});
// 見晴らし台は、内側の面に当てる。手すりの外から、奥の灯室を指せるようにするため
GALLERY.shape.material.side = THREE.BackSide;

// ---- 灯台の物を、高さと半径で部品に分ける ----
const span = new THREE.Box3();
function ownerOf(object) {
  if (object.isGroup) return object === door.parent ? ENTRY : TOWER;   // 窓は、塔に含める
  const { min, max } = span.setFromObject(object), y = (min.y + max.y) / 2;
  if (y > RAIL && max.x > 0.5) return GALLERY;           // 手すり
  if (y > RAIL + 0.545) return ROOF;                     // 避雷針まで
  return PARTS.find((part) => part !== ENTRY && y > part.y[0] && y < part.y[1]);
}
for (const object of lighthouse.children.filter((child) => !shapes.includes(child))) {
  const owner = ownerOf(object);
  object.traverse((mesh) => {
    if (!mesh.isMesh || shapes.includes(mesh) || mesh.material === paint.lamp) return;
    mesh.material = mesh.material.clone();               // 同じ材質を使う、ほかの部品と分ける
    owner.materials.push({ material: mesh.material, color: mesh.material.color.clone() });
  });
}

// ---- 枠に重ねる物：部品のボタン、名前のラベル、説明と引き出し線 ----
document.body.insertAdjacentHTML('beforeend', `
  <style>
    #list, #tag, #card, #line { position: absolute; }
    #list, #tag, #card { font: 12px/1.6 system-ui, sans-serif; color: #20282b; }
    #list { left: 14px; top: 50%; transform: translateY(-50%); display: grid; gap: 6px; }
    #list button { font: inherit; color: inherit; text-align: left; padding: 5px 12px;
      border-radius: 8px; border: 1px solid rgba(28, 42, 48, 0.3); background: #f6f8f8; }
    #list button[aria-pressed="true"] { background: #1c2a30; color: #fff; font-weight: 700; }
    #list button:focus-visible { outline: 3px solid #1c2a30; outline-offset: 2px; }
    #tag, #card { border-radius: 8px; background: rgba(255, 255, 255, 0.92); }
    #tag { left: 0; top: 0; padding: 1px 9px; pointer-events: none; white-space: nowrap; }
    #card { right: 14px; width: min(246px, 30vw); padding: 9px 13px; box-sizing: border-box; }
    #card b { display: block; font-size: 14px; }
    #tag:empty { visibility: hidden; }
    #card:empty { opacity: 0; pointer-events: none; }
    #line { height: 1px; background: #1c2a30; }
    @media (max-width: 639px) {
      #list { left: 8px; right: 8px; top: auto; bottom: 8px; transform: none;
        display: flex; flex-wrap: wrap; justify-content: center; }
      #card { left: 8px; right: 8px; bottom: 84px; margin: auto; width: auto;
        max-width: 420px; }
      #line { display: none; }
    }
  </style>
  <div id="list" role="group" aria-label="灯台の部品"></div>
  <div id="line"></div>
  <p id="card" aria-live="polite"></p>
  <div id="tag" aria-hidden="true"></div>`);
const el = (id) => document.getElementById(id);

// ---- 選ぶ：ボタンからも、灯台からも、同じ関数を通る ----
let chosen = null;
function choose(part) {
  chosen = part === chosen ? null : part;                // 同じ部品をもう一度選ぶと、元に戻る
  for (const item of PARTS) {
    item.button.setAttribute('aria-pressed', item === chosen);
    const bright = !chosen || item === chosen ? 1 : 0.5;   // 選んだ部品のほかを、暗くする
    for (const { material, color } of item.materials) {
      material.color.copy(color).multiplyScalar(bright);
    }
  }
  paint.lamp.emissiveIntensity = chosen === LANTERN ? 4 : 1.4;
  el('card').innerHTML = chosen ? `<b>${chosen.name}</b>${chosen.note}` : '';
  redraw();
}
for (const part of PARTS) {
  part.button = document.createElement('button');
  part.button.textContent = part.name;
  part.button.addEventListener('click', () => choose(part));
  el('list').append(part.button);
}
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') choose(chosen); });

// ---- 画面の位置から、触れている部品を求める ----
const raycaster = new THREE.Raycaster(), pointer = new Vector2();
function partAt({ clientX, clientY }) {
  const frame = canvas.getBoundingClientRect();
  const across = (clientX - frame.left) / frame.width;
  const down = (clientY - frame.top) / frame.height;
  pointer.set(across * 2 - 1, 1 - down * 2);
  raycaster.setFromCamera(pointer, camera);
  const [hit] = raycaster.intersectObjects(shapes, false);   // 近い順なので、先頭がいちばん手前
  return hit ? hit.object.userData.part : null;
}

// ---- 触れたら名前を出す：動いたときは位置を覚えるだけにして、調べるのは1枚に1回 ----
const tag = el('tag');
function showName(part, { clientX, clientY }) {          // 枠の右と下の端では、内側にとどめる
  tag.textContent = part ? part.name : '';
  const x = Math.min(clientX + 14, innerWidth - tag.offsetWidth - 8);
  const y = Math.min(clientY + 12, innerHeight - tag.offsetHeight - 8);
  tag.style.translate = `${x}px ${y}px`;
  canvas.style.cursor = part ? 'pointer' : 'grab';
}
let last = null;
canvas.addEventListener('pointermove', (e) => { last = e; });
canvas.addEventListener('pointerleave', () => { last = null; tag.textContent = ''; });
onFrame.push(() => {
  if (!last) return;
  showName(last.buttons ? null : partAt(last), last);    // 視点を回している間は、名前を出さない
  last = null;                                           // 次に動くまでは、調べない
});

// ---- 押した所と離した所が近いときだけ、選んだと数える ----
let press = null;
canvas.addEventListener('pointerdown', (e) => { press = e; });
canvas.addEventListener('click', (e) => {                // 視点を回して離したときにも届く
  if (!press) return;
  const moved = Math.hypot(e.clientX - press.clientX, e.clientY - press.clientY);
  if (moved <= 6) choose(partAt(e) ?? chosen);           // 何も無い所を選ぶと、元に戻る
});

// ---- カメラと、選んだ部品から説明へ引く線 ----
let upDown = false;
function arrange() {
  upDown = innerWidth < 640;                             // 幅の狭い枠では、説明を下に置く
  el('card').style.top = '';                             // 横に並べるときは、描くたびに決める
  Object.assign(view, { r: upDown ? 19.8 : 13.7, theta: 0.55, phi: 1.36 });
  view.target.set(0, upDown ? 0.5 : 2.04, 0);
  camera.fov = 22;
  // 横に並べるときは、幅の足りない分だけ、灯台を左へ寄せる
  camera.filmOffset = upDown ? 0 : Math.max(0, 830 - innerWidth) * 0.006;
  camera.updateProjectionMatrix();
  placeCamera();
}
arrange();
window.addEventListener('resize', arrange);
const drawLayers = draw, at = new Vector3(), right = new Vector3();
draw = () => {
  drawLayers();
  el('line').hidden = !chosen;
  if (!chosen || upDown) return;
  const card = el('card'), [bottom, top] = chosen.r;
  right.setFromMatrixColumn(camera.matrixWorld, 0);      // 画面の右を向く矢印
  chosen.shape.getWorldPosition(at).addScaledVector(right, (bottom + top) / 2).project(camera);
  const x = (at.x + 1) / 2 * innerWidth, y = Math.round((1 - at.y) / 2 * innerHeight);
  const lowest = innerHeight - card.offsetHeight - 14;
  card.style.top = `${Math.max(14, Math.min(lowest, y - 20))}px`;
  Object.assign(el('line').style, {
    left: `${x}px`, top: `${y}px`, width: `${card.offsetLeft - x}px`,
  });
};

listen({ shapes: false }, (p) => {
  for (const shape of shapes) shape.visible = p.shapes;
  redraw();
});
choose(TOWER);                                           // 最初は、塔を選んでおく

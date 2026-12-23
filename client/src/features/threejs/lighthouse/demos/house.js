import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ---- 画面：左に部品の一覧、右に家。縦長の枠では、上に一覧、下に家 ----
const wide = innerWidth > 560;
Object.assign(view, { r: wide ? 8.2 : 13, theta: 0.55, phi: 1.2, minR: 1.6, maxR: 16 });
view.target.set(0, wide ? 1 : 2.55, 0);
camera.fov = 30;
camera.filmOffset = wide ? -4.5 : 0;                     // 絵の中心を、右へずらす
camera.updateProjectionMatrix();
placeCamera();

const style = document.createElement('style');
style.textContent = `
  .card {
    position: fixed; box-sizing: border-box; padding: 6px 10px; border-radius: 8px;
    font: 12px/1.6 system-ui, sans-serif; color: #1d2a30; background: rgba(255, 255, 255, 0.86);
  }
  #parts { left: 10px; top: 10px; width: 226px; line-height: 24px; overflow: auto; }
  #parts { max-height: ${wide ? 'calc(100% - 20px)' : '41%'}; }
  #parts details details, #parts button { margin-left: 12px; }
  #parts summary, #parts button { padding: 0 4px; border-radius: 4px; cursor: pointer; }
  #parts summary:hover, #parts button:hover { text-decoration: underline; }
  #parts button {
    display: block; width: calc(100% - 12px); padding-left: 18px; text-align: left;
    border: 0; font: inherit; color: inherit; background: none;
  }
  #parts span { float: right; font-variant-numeric: tabular-nums; }
  #parts [aria-current] { background: #155e6c; color: #fff; }
  #size { right: 10px; bottom: 10px; }
  #note { left: 50%; top: 50%; transform: translate(-50%, -50%); }`;
document.head.append(style);
function card(id) {
  const box = document.createElement('div');
  box.id = id;
  box.className = 'card';
  document.body.append(box);
  return box;
}
const note = card('note');
note.setAttribute('role', 'status');
note.textContent = '模型を読み込んでいます';

// ---- ランタンの灯：点光源。昼は消しておく ----
const flame = new THREE.PointLight(0xffb866, 0.6, 2.4);
flame.visible = false;
flame.castShadow = true;
flame.shadow.mapSize.set(512, 512);
Object.assign(flame.shadow, { bias: -0.002, normalBias: 0.006 });
Object.assign(flame.shadow.camera, { near: 0.03, far: 3 });
// 描くたびに、光の出る点を炎の中でずらす。重ねると、影がやわらかくなる
onLayer.push((n) => {
  const shift = (k, wide) => (spread(n, k) - 0.5) * wide;
  flame.position.set(shift(0, 0.036), shift(1, 0.058) - 0.125, shift(2, 0.036));
});

// ---- 読み込み：影・動き・灯・一覧を付ける ----
// 同じ形に、材質を3つまで重ねて描く。色の上に、面の網と、選んだ印を足す
const net = new THREE.MeshBasicMaterial({
  color: 0x14252c, wireframe: true, transparent: true, opacity: 0.3,
});
const mark = new THREE.MeshBasicMaterial({ color: 0x18a5c0, transparent: true, opacity: 0.5 });
const behind = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
const materials = {};                                    // 材質の名前から、材質を引く表
let house = null, mixer = null, chosen = null;

new GLTFLoader().load('/models/keeper-house.glb', (gltf) => {
  house = gltf.scene.children[0];                        // ファイルの中の、いちばん上の入れ物
  house.traverse((part) => {
    if (!part.isMesh) return;
    const { material, geometry } = part;
    materials[material.name] = material;
    part.castShadow = part.receiveShadow = material.name !== 'glass';
    Object.assign(material, behind);                     // 色の面を少し奥へずらし、網を上に出す
    geometry.groups = [0, 1, 2].map((i) => ({ start: 0, count: Infinity, materialIndex: i }));
    part.material = [material, net, null];
  });
  scene.add(gltf.scene);
  mixer = new THREE.AnimationMixer(gltf.scene);
  for (const clip of gltf.animations) mixer.clipAction(clip).play();
  // 名前で部品を探し、灯を子にする。ランタンと一緒にゆれる
  house.getObjectByName('Lantern').add(flame);
  const parts = card('parts');
  parts.setAttribute('role', 'group');
  parts.setAttribute('aria-label', '部品の一覧');
  parts.append('部品の名前と、三角形の数');
  list(house, parts, true);
  note.remove();
  apply(params);
}, ({ loaded, total }) => {
  const done = total ? `（${Math.round(loaded / total * 100)}%）` : '';
  note.textContent = '模型を読み込んでいます' + done;
}, (error) => {
  note.textContent = `模型を読み込めませんでした（${error.message}）`;
});

// ---- 部品の一覧：ファイルの中の階層を、そのまま画面に並べる ----
function triangles(part) {
  let count = 0;
  part.traverse(({ isMesh, geometry }) => { if (isMesh) count += geometry.index.count / 3; });
  return count;
}
function list(part, parent, open) {
  const row = document.createElement(part.isMesh ? 'button' : 'summary');
  const count = document.createElement('span');
  count.textContent = triangles(part).toLocaleString();
  row.append(part.name, count);
  row.addEventListener('click', (event) => {
    if (part === house) event.preventDefault();          // いちばん上の行は、開いたままにする
    choose(part, row);
  });
  if (part.isMesh) { parent.append(row); return; }
  const group = document.createElement('details');       // 開いたり閉じたりできる、HTMLの部品
  group.open = open;
  group.append(row);
  parent.append(group);
  for (const child of part.children) if (!child.isLight) list(child, group, false);
}

// ---- 選んだ部品：面に色を重ね、囲む箱（Box3）と大きさを出す ----
const around = new THREE.Box3(), frame = new THREE.Box3Helper(around, 0x0c7f96);
const size = card('size'), lengths = new THREE.Vector3();
size.setAttribute('role', 'status');
size.hidden = true;
frame.visible = false;
scene.add(frame);
function choose(part, row) {
  document.querySelector('[aria-current]')?.removeAttribute('aria-current');
  house.traverse(({ isMesh, material }) => { if (isMesh) material[2] = null; });
  chosen = chosen === part ? null : part;                // もう一度押すと、選ぶのをやめる
  frame.visible = chosen !== null;
  size.hidden = !chosen;
  redraw();
  if (!chosen) return;
  row.setAttribute('aria-current', 'true');
  part.traverse(({ isMesh, material }) => { if (isMesh) material[2] = mark; });
  around.setFromObject(part).getSize(lengths);
  const [x, y, z] = lengths.toArray().map((n) => n.toFixed(2));
  const made = part.isMesh ? `・材質 ${part.material[0].name}` : '';
  size.textContent = `${part.name}${made}・幅${x}・高さ${y}・奥行き${z}`;
}

// ---- 操作の値の反映と、1枚ごとの動き ----
const params = { speed: 1, net: false, night: false };
let dark = null;                                         // いまの照明。昼はfalse、夜はtrue
function apply({ speed, net: showNet, night }) {
  if (!house) return;
  mixer.timeScale = speed;
  net.visible = showNet;
  redraw();
  if (night === dark) return;                            // 昼夜が同じなら、照明は作り直さない
  dark = night;
  relight(night ? { key: 0.03, rim: 0.4, room: 0.14 } : { key: 1, rim: 1, room: 1 });
  renderer.toneMappingExposure = night ? 1.4 : 0.8;
  // 同じ材質を使う窓が、全部いっしょに光る
  materials.pane.emissive.set(night ? 0xffa544 : 0x000000);
  materials.pane.emissiveIntensity = 2.5;
  materials.lamp.emissiveIntensity = night ? 40 : 1.4;
  flame.visible = night;
}
listen(params, apply);
let last = 0;
onFrame.push((now) => {
  if (mixer) mixer.update(now - last);                   // 経過した秒数だけ、動きを進める
  last = now;
  moving = !paused && params.speed > 0;                  // 止まっている間は、重ねて細部を出す
  if (chosen) around.setFromObject(chosen);              // 動く部品にも、囲む箱が付いていく
});

// 基礎編・応用編・データ可視化編と、海のシェーダー編の前半のプレビューで共通に使う土台。
// プレビューは素のThree.js（グローバルのTHREE）で動くので、各デモはこの文字列の後ろに自分のコードをつなぐ。

const SCREEN = `// ---- 土台：レンダラー・シーン・カメラ ----
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdde6e8);
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 200);
const canvas = renderer.domElement;
canvas.tabIndex = 0;                             // Tabキーで選べるようにする
canvas.setAttribute('role', 'img');
canvas.setAttribute('aria-label', '3Dの表示');
`;

const VIEW = `
// ---- 視点の操作：ドラッグ・2本の指・ホイール・矢印キー ----
// カメラは「注視点からの距離・水平の角度・見下ろす角度」で置く（球面座標）
const view = { r: 15, minR: 4, maxR: 40, theta: 0.75, phi: 0.95, target: new THREE.Vector3(0, -1, 0) };
function placeCamera() {
  camera.position.set(
    view.target.x + view.r * Math.sin(view.phi) * Math.sin(view.theta),
    view.target.y + view.r * Math.cos(view.phi),
    view.target.z + view.r * Math.sin(view.phi) * Math.cos(view.theta)
  );
  camera.lookAt(view.target);
  camera.updateMatrixWorld();                    // 描く前でも、カメラの位置を計算に使える
}
placeCamera();
// ドラッグか矢印キーで角度を、2本の指・1回クリックした後のホイール・＋－キーで距離を変える
function turn(dTheta, dPhi) {
  view.theta += dTheta;
  view.phi = Math.min(1.5, Math.max(0.15, view.phi + dPhi));
  placeCamera();
}
function zoom(rate) {
  view.r = Math.min(view.maxR, Math.max(view.minR, view.r * rate));
  placeCamera();
}
canvas.style.touchAction = 'pan-y';   // 指を縦に払ったときは、ページを動かす
canvas.setAttribute('aria-label', '3Dの表示。矢印キーで視点を回し、プラスとマイナスのキーで近づく・離れる');
const held = new Map();                          // 押している指（マウスなら1つ）と、その位置
let wheelOn = false;
const fingerGap = () => { const [a, b] = [...held.values()]; return Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])); };
canvas.addEventListener('pointerdown', (e) => {
  held.set(e.pointerId, [e.clientX, e.clientY]);
  wheelOn = true;
  canvas.setPointerCapture(e.pointerId);         // 枠の外まで動かしても、続けて受け取る
});
canvas.addEventListener('pointermove', (e) => {
  if (!e.buttons) held.delete(e.pointerId);      // 右クリックのメニューなどで、離した合図が届かなかったとき
  const from = held.get(e.pointerId);
  if (!from) return;
  const before = held.size === 2 ? fingerGap() : 0;
  held.set(e.pointerId, [e.clientX, e.clientY]);
  if (before) zoom(before / fingerGap());        // 2本の指の間が広がった分だけ近づく
  else turn((from[0] - e.clientX) * 0.006, (from[1] - e.clientY) * 0.006);
});
['pointerup', 'pointercancel'].forEach((type) => canvas.addEventListener(type, (e) => { held.delete(e.pointerId); }));
canvas.addEventListener('pointerleave', () => { if (!held.size) wheelOn = false; });
canvas.addEventListener('wheel', (e) => {
  // 1回クリックするまでと、距離を変えられないデモでは、ページの移動に使う
  if (!wheelOn || view.minR === view.maxR) return;
  e.preventDefault();
  zoom(1 + e.deltaY * 0.001);
}, { passive: false });
canvas.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;   // ブラウザの拡大縮小や「戻る」のキーは、そのまま通す
  const move = { ArrowLeft: [-0.08, 0], ArrowRight: [0.08, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[e.key];
  if (move) turn(...move);
  else if (e.key === '+' || e.key === ';') zoom(0.9);
  else if (e.key === '-') zoom(1.1);
  else return;
  e.preventDefault();
});
`;

const LOOP = `
// ---- 毎フレームの処理と、ページの操作パネルとのやり取り ----
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});
// 毎フレーム呼ぶ処理をここに足していく
const onFrame = [];
// 最後に1枚描く処理。後につなぐ部品で差し替えられる
let draw = () => renderer.render(scene, camera);
// ページの操作パネルから届く値を受け取り、変わったときだけapplyを呼ぶ。何度届いても、反映は1フレームに1回
function listen(params, apply) {
  let changed = true;
  window.addEventListener('message', (e) => {
    if (e.source !== window.parent || !e.data || e.data.type !== 'demo-params') return;
    if (Object.entries(e.data.values).every(([key, value]) => params[key] === value)) return;
    Object.assign(params, e.data.values);
    changed = true;
  });
  onFrame.push(() => { if (changed) { changed = false; apply(params); } });
}
// ページの「止める」ボタンが押されている間は時刻を進めず、画面の外にある間は描かない
let paused = false, visible = true, clock = 0, lastMs = null;
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; }).observe(canvas);
window.addEventListener('message', (e) => {
  if (e.source === window.parent && e.data && e.data.type === 'demo-pause') paused = e.data.paused;
});
window.parent.postMessage({ type: 'demo-ready' }, '*');
renderer.setAnimationLoop((ms) => {
  if (!visible) { lastMs = null; return; }
  if (!paused && lastMs !== null) clock += (ms - lastMs) / 1000;
  lastMs = ms;
  for (const f of onFrame) f(clock);
  draw();
});
`;

/** 土台：レンダラー・シーン・カメラと、視点を回す・寄る操作（マウス・指・キーボード） */
export const STAGE = SCREEN + VIEW + LOOP;

/** 視点の操作を外した土台。`OrbitControls`のような、別の操作を付けるデモで使う */
export const STAGE_WITHOUT_VIEW = SCREEN + LOOP;

// データ可視化編と海のシェーダー編のプレビューで共通に使う土台。
// プレビューは素のThree.js（グローバルのTHREE）で動くので、各デモはこの文字列の後ろに自分のコードをつなぐ。

/** 土台：レンダラー・シーン・カメラと、視点を回す・寄る操作（マウス・指・キーボード） */
export const STAGE = `// ---- 土台：レンダラー・シーン・カメラ ----
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdde6e8);
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 200);

// カメラは「注視点からの距離・水平の角度・見下ろす角度」で置く（球面座標）
const view = { r: 15, maxR: 40, theta: 0.75, phi: 0.95, target: new THREE.Vector3(0, -1, 0) };
function placeCamera() {
  camera.position.set(
    view.target.x + view.r * Math.sin(view.phi) * Math.sin(view.theta),
    view.target.y + view.r * Math.cos(view.phi),
    view.target.z + view.r * Math.sin(view.phi) * Math.cos(view.theta)
  );
  camera.lookAt(view.target);
}
placeCamera();
// ドラッグか矢印キーで角度を、1回クリックした後のホイールか＋－キーで距離を変える
function turn(dTheta, dPhi) {
  view.theta += dTheta;
  view.phi = Math.min(1.5, Math.max(0.15, view.phi + dPhi));
  placeCamera();
}
function zoom(rate) {
  view.r = Math.min(view.maxR, Math.max(4, view.r * rate));
  placeCamera();
}
const canvas = renderer.domElement;
canvas.style.touchAction = 'pan-y pinch-zoom';   // 指を縦に払ったときは、ページを動かす
canvas.tabIndex = 0;
canvas.setAttribute('role', 'img');
canvas.setAttribute('aria-label', '3Dの表示。矢印キーで視点を回し、プラスとマイナスのキーで近づく・離れる');
let drag = null, wheelOn = false;
canvas.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; wheelOn = true; });
canvas.addEventListener('pointerleave', () => { if (!drag) wheelOn = false; });
['pointerup', 'pointercancel'].forEach((type) => window.addEventListener(type, () => { drag = null; }));
window.addEventListener('pointermove', (e) => {
  if (!e.buttons) drag = null;                   // 右クリックのメニューなどで、離した合図が届かなかったとき
  if (!drag) return;
  turn((drag[0] - e.clientX) * 0.006, (drag[1] - e.clientY) * 0.006);
  drag = [e.clientX, e.clientY];
});
canvas.addEventListener('wheel', (e) => {
  if (!wheelOn) return;                          // 1回クリックするまでは、ページの移動に使う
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
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});
// 毎フレーム呼ぶ処理をここに足していく
const onFrame = [];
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
  renderer.render(scene, camera);
});
`;

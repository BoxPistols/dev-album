// データ可視化編と海のシェーダー編のプレビューで共通に使う土台。
// プレビューは素のThree.js（グローバルのTHREE）で動くので、各デモはこの文字列の後ろに自分のコードをつなぐ。

/** 土台：レンダラー・シーン・カメラと、ドラッグで回す・ホイールで寄る操作 */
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
// ドラッグで角度を、ホイールで距離を変える
let drag = null;
renderer.domElement.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; });
window.addEventListener('pointerup', () => { drag = null; });
window.addEventListener('pointermove', (e) => {
  if (!drag) return;
  view.theta -= (e.clientX - drag[0]) * 0.006;
  view.phi = Math.min(1.5, Math.max(0.15, view.phi - (e.clientY - drag[1]) * 0.006));
  drag = [e.clientX, e.clientY];
  placeCamera();
});
renderer.domElement.addEventListener('wheel', (e) => {
  e.preventDefault();
  view.r = Math.min(view.maxR, Math.max(4, view.r * (1 + e.deltaY * 0.001)));
  placeCamera();
}, { passive: false });
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});
// 毎フレーム呼ぶ処理をここに足していく
const onFrame = [];
// ページの「止める」ボタンが押されている間は、時刻を進めない
let paused = false, clock = 0, lastMs = null;
window.addEventListener('message', (e) => {
  if (e.source === window.parent && e.data && e.data.type === 'demo-pause') paused = e.data.paused;
});
window.parent.postMessage({ type: 'demo-ready' }, '*');
renderer.setAnimationLoop((ms) => {
  if (!paused && lastMs !== null) clock += (ms - lastMs) / 1000;
  lastMs = ms;
  for (const f of onFrame) f(clock);
  renderer.render(scene, camera);
});
`;

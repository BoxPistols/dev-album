// データ可視化編のプレビューで共通に使うコード片。
// プレビューは素のThree.js（グローバルの THREE）で動くので、各デモはこの文字列をつないで1本のコードにする。
// 学習者が書き換えて試せるよう、各片は短く、何をしているかをコメントで書く。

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
const view = { r: 15, theta: 0.75, phi: 0.95, target: new THREE.Vector3(0, -1, 0) };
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
  view.r = Math.min(40, Math.max(4, view.r * (1 + e.deltaY * 0.001)));
  placeCamera();
}, { passive: false });
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});
// 毎フレーム呼ぶ処理をここに足していく
const onFrame = [];
renderer.setAnimationLoop((ms) => {
  const t = ms / 1000;
  for (const f of onFrame) f(t);
  renderer.render(scene, camera);
});
`;

/** 架空の港の水深データ。N×Nの格子に、水深（m）を入れる。陸はNaN */
export const HARBOR_DATA = `// ---- 架空の港の水深データ（N×Nの格子・単位はm・陸はNaN） ----
const N = 96;          // 格子の数（一辺）
const SIZE = 10;       // 3D上の一辺の長さ（10 = 1000mとみなす）
function hash(x, y) { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
function smooth(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 4; i++) { s += a * smooth(x * f, y * f); f *= 2; a *= 0.5; } return s; }
// x：東向き0〜1、z：南向き0〜1。南の端に陸と港がある
function depthAt(x, z) {
  const shore = 0.8 + 0.05 * Math.sin(x * 6.5);
  const harbor = x > 0.34 && x < 0.52 && z > 0.7 && z < 0.88;
  if (harbor) return 4.5 + (fbm(x * 9, z * 9) - 0.5);
  if (z > shore) return NaN;                                   // 陸
  const off = shore - z;
  let d = 1 + 26 * Math.min(1, off / 0.8) + (fbm(x * 5, z * 5) - 0.5) * 5;
  d -= 8 * Math.exp(-((x - 0.76) ** 2 + (z - 0.33) ** 2) / 0.006); // 沖の岩礁
  if (Math.abs(x - 0.43) < 0.03 && z > 0.48 && z < 0.74) d = Math.max(d, 6.5); // 航路
  return Math.max(0.5, d);
}
const depth = new Float32Array(N * N);
for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) depth[iz * N + ix] = depthAt(ix / (N - 1), iz / (N - 1));
`;

/** 格子から地形のメッシュを作る（第2ページの内容をまとめた関数） */
export const BUILD_TERRAIN = `// ---- 格子から地形のメッシュを作る ----
const EXAG = 6;                 // 高さの強調（深さだけを6倍に見せる）
const M_PER_UNIT = 100;         // 3Dの1単位 = 100m
function heightOf(d) { return Number.isNaN(d) ? 0.3 : -d * EXAG / M_PER_UNIT; }
function buildTerrain(material) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * N * 3);
  for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) {
    const i = iz * N + ix;
    pos[i * 3] = (ix / (N - 1) - 0.5) * SIZE;
    pos[i * 3 + 1] = heightOf(depth[i]);
    pos[i * 3 + 2] = (iz / (N - 1) - 0.5) * SIZE;
  }
  const index = [];
  for (let iz = 0; iz < N - 1; iz++) for (let ix = 0; ix < N - 1; ix++) {
    const a = iz * N + ix, b = a + 1, c = a + N, d = c + 1;
    index.push(a, c, b, b, c, d);   // 1マスを2つの三角形に
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}
`;

/** 水深を色にする（第3ページの内容をまとめた関数） */
export const DEPTH_COLORS = `// ---- 水深を色にする（浅い→深い） ----
const STOPS = ['#f2e2b0', '#9fdccb', '#45b0cc', '#2577b3', '#1b4a86', '#162f5c'].map((h) => new THREE.Color(h));
const LAND = new THREE.Color('#cfcfcc');
function colorOfDepth(d, out) {
  if (Number.isNaN(d)) return out.copy(LAND);
  const t = Math.min(1, Math.max(0, d / 26)) * (STOPS.length - 1);
  const k = Math.min(STOPS.length - 2, Math.floor(t));
  return out.copy(STOPS[k]).lerp(STOPS[k + 1], t - k);
}
function paintByDepth(geo) {
  const col = new Float32Array(N * N * 3), c = new THREE.Color();
  for (let i = 0; i < N * N; i++) { colorOfDepth(depth[i], c); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}
`;

/** 光（半球光と平行光） */
export const LIGHTS = `// ---- 光：空と地面から来る柔らかい光＋太陽の光 ----
scene.add(new THREE.HemisphereLight(0xffffff, 0x334455, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 2.4);
sun.position.set(-6, 9, 4);
scene.add(sun);
`;

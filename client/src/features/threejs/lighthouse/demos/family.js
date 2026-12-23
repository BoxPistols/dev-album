// ---- 灯室の部品を選び、1つの入れ物に移す ----
moving = false;                                          // 値や視点が変わったときだけ、描き直す
const size = new THREE.Box3();
const upper = lighthouse.children.filter((part) => {
  size.setFromObject(part);
  return size.min.y > RAIL - 0.01 && size.max.x < 0.5;   // 見晴らし台より上で、手すりより内側
});
const lantern = new THREE.Group();                       // 灯室の入れ物。灯台の子にする
lantern.position.y = RAIL;
lighthouse.add(lantern);
upper.forEach((part) => lantern.attach(part));           // 見た目の位置を変えずに、親を替える
put(lighthouse, drum(0.2, 0.2, 0.06), paint.brass, 0, RAIL + 0.03, 0);   // 灯室をはめる突起

// ---- 名前のラベル：3Dの点を画面の位置に直し、HTMLを重ねる ----
function tag(css, text = '') {
  const el = document.createElement('div');
  el.style.cssText = `position:fixed; left:0; top:0; pointer-events:none; white-space:nowrap;
    font:12px/1.6 system-ui, sans-serif; color:#20282b; ${css}`;
  el.textContent = text;
  document.body.append(el);
  return el;
}
const point = new THREE.Vector3();
function place(el, object, x, y, z, shift) {
  object.localToWorld(point.set(x, y, z)).project(camera);   // 画面の真ん中が0、端が±1になる
  const left = (point.x + 1) / 2 * innerWidth, below = (1 - point.y) / 2 * innerHeight;
  el.style.transform = `translate(${left}px, ${below}px) translate(${shift})`;
}

// ---- 原点と軸：丸い点・細い棒・矢じり。物に隠れた所は、破線にして見せる ----
const COLORS = { x: '#b5382a', y: '#4b7d3e', z: '#2c6c9c' };
const DASH = 0.1;                                        // 破線の、1本とすき間を合わせた長さ
const behind = (color) => new THREE.MeshBasicMaterial({  // 手前に何かがある所だけに描く
  color, depthFunc: THREE.GreaterDepth, depthWrite: false, transparent: true, opacity: 0.6,
});
const arms = [], at = new THREE.Matrix4();
function arm(parent, name, thick, long) {
  const bar = new THREE.Group();
  if (name === 'x') bar.rotation.z = -Math.PI / 2;       // 上向きの棒を、右へ倒す
  if (name === 'z') bar.rotation.x = Math.PI / 2;        // 上向きの棒を、手前へ倒す
  parent.add(bar);
  const color = COLORS[name];
  const solid = new THREE.MeshStandardMaterial({ color, roughness: 0.45 });
  const rod = (r, height) => new THREE.CylinderGeometry(r, r, height, 16);
  const line = put(bar, rod(thick, 1).translate(0, 0.5, 0), solid, 0, 0, 0);
  const head = put(bar, new THREE.ConeGeometry(thick * 3, thick * 10, 24), solid, 0, 0, 0);
  const dashes = new THREE.InstancedMesh(rod(thick * 0.7, DASH / 2), behind(color), 40);
  for (let i = 0; i < 40; i++) dashes.setMatrixAt(i, at.makeTranslation(0, i * DASH, 0));
  bar.add(dashes);
  const letter = tag(`color:${color}; font-weight:700; font-size:13px;
    text-shadow:0 0 3px #fff, 0 0 3px #fff, 0 0 3px #fff`, name);
  const setLength = (length) => {                        // 矢じりの先を、lengthに合わせる
    head.position.y = length - thick * 5;
    line.scale.y = head.position.y;
    dashes.count = Math.floor(head.position.y / DASH);
  };
  setLength(long);
  const item = { bar, letter, setLength, y: long + 0.13, shift: '-50%, -50%' };
  arms.push(item);
  return item;
}
for (const [parent, r] of [[lighthouse, 0.07], [lantern, 0.05]]) {
  const ball = new THREE.SphereGeometry(r, 32, 24);
  put(parent, ball, paint.iron, 0, 0, 0);
  put(parent, ball, behind('#24292d'), 0, 0, 0);
}
for (const name of ['x', 'z']) {
  arm(lighthouse, name, 0.018, 2.1);
  arm(lantern, name, 0.013, 0.95);
}
arm(lantern, 'y', 0.013, 1.42);
const reach = arm(lighthouse, 'y', 0.018, RAIL);         // 親の原点から、子の原点まで
Object.assign(reach, { y: 2.57, shift: '-20px, -50%' }); // 塔の中を通るので、ラベルは横に出す

// ---- 値のラベル：親と子の、位置と向き ----
const CARD = 'background:rgba(255,255,255,0.84); border-radius:8px; padding:6px 10px';
const childCard = tag(CARD), parentCard = tag(CARD);
const list = (title, { position, rotation }) => `<b>${title}</b>
  <br><code>position.y</code> ${position.y.toFixed(2)}
  <br><code>rotation.y</code> ${rotation.y.toFixed(2)}`;
const drawLayers = draw;
draw = () => {
  camera.updateMatrixWorld();
  if (!main.seen.equals(camera.matrixWorld)) redraw();   // 視点が動いたら、最初から重ね直す
  const before = main.count;
  drawLayers();
  if (main.count === before) return;                     // 重ね終わったら、ラベルもそのまま残す
  for (const { bar, letter, y, shift } of arms) place(letter, bar, 0, y, 0, shift);
  if (innerWidth < 560) {                                // 狭い画面では、上の左右の角に置く
    childCard.style.transform = 'translate(10px, 10px)';
    parentCard.style.transform = 'translate(calc(100vw - 100% - 10px), 10px)';
    return;
  }
  place(childCard, scene, 0, lantern.position.y + 0.55, 0, '100px, -50%');
  place(parentCard, scene, 0, 1.5, 0, '100px, -50%');
};

// ---- 操作：親の向きと、子の高さだけを変える ----
Object.assign(view, { r: 14.6, theta: 0.62, phi: 1.24 });
view.target.set(0, 2.25, 0);
camera.fov = 26;
camera.updateProjectionMatrix();
placeCamera();
listen({ turn: 0, height: 3.5 }, (p) => {
  lighthouse.rotation.y = THREE.MathUtils.degToRad(p.turn);   // 度を、ラジアンに直して渡す
  lantern.position.y = p.height;
  reach.setLength(p.height);
  childCard.innerHTML = list('子：灯室', lantern);
  parentCard.innerHTML = list('親：灯台', lighthouse);
  redraw();
});

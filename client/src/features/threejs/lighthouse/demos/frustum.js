// ---- 灯台を撮るカメラと、三脚 ----
moving = false;                                          // 値や視点が変わったときだけ、描き直す
const shot = new THREE.PerspectiveCamera();              // 右の絵を撮るカメラ
const EYE = 3, LOOK = 1.8;                               // カメラの高さと、狙う高さ
const rig = new THREE.Group(), tripod = new THREE.Group();   // rigの原点は、レンズの先
scene.add(rig, tripod);
put(rig, box(0.6, 0.44, 0.34), paint.iron, 0, 0, 0.72);
put(rig, box(0.62, 0.1, 0.36), paint.brass, 0, 0.23, 0.72);
put(rig, box(0.22, 0.12, 0.24), paint.iron, 0, 0.33, 0.72);
put(rig, drum(0.17, 0.17, 0.5).rotateX(Math.PI / 2), paint.iron, 0, 0, 0.31);
put(rig, drum(0.18, 0.23, 0.14).rotateX(Math.PI / 2), paint.brass, 0, 0, 0.07);
put(rig, new THREE.SphereGeometry(0.18, 48, 24).scale(1, 1, 0.3), paint.pane, 0, 0, 0);

const UP = new THREE.Vector3(0, 1, 0), along = new THREE.Vector3();
const rodShape = (r) => new THREE.CylinderGeometry(r, r, 1, 12);
function stretch(rod, from, to) {                        // 棒を、2点を結ぶ長さと向きに変える
  along.subVectors(to, from);
  rod.position.copy(from).addScaledVector(along, 0.5);
  rod.scale.y = along.length();
  rod.quaternion.setFromUnitVectors(UP, along.normalize());
}
const neck = new THREE.Vector3(0, EYE - 0.24, 0.75), foot = new THREE.Vector3();
put(tripod, drum(0.13, 0.13, 0.3), paint.brass, 0, neck.y, neck.z);
for (const a of [0, 2.1, 4.2]) {
  foot.set(Math.sin(a), 0, neck.z + Math.cos(a));
  stretch(put(tripod, rodShape(0.035), paint.wood, 0, 0, 0), neck, foot);
  put(tripod, drum(0.08, 0.1, 0.06), paint.iron, foot.x, 0.03, foot.z);
}
// 影を作る範囲は、原点から5ずつ。真ん中を手前へずらし、床も広げて、三脚の影まで出す
const SHIFT = 3.3;
floor.scale.setScalar(1.4);
for (const { light } of [...LAMPS, dome]) light.target.position.z = SHIFT;
onLayer.push(() => { for (const { light } of [...LAMPS, dome]) light.position.z += SHIFT; });

// 切り口：面の裏側を1色で塗った灯台を、同じ場所に重ねる。切れた所だけ、裏側が見える
const NEAR = '#c9762b', FAR = '#2f7f86';                 // 手前の限界と、奥の限界の色
const section = new THREE.MeshBasicMaterial({ color: NEAR, side: THREE.BackSide });
const inner = lighthouse.clone();
inner.position.y = 0.003;                                // 同じ高さで重なる面の、上に出す
inner.traverse((o) => {
  o.layers.set(2);
  o.visible = o.material !== paint.glass;
  o.castShadow = false;
  if (o.material) o.material = section;
});
scene.add(inner);
shot.layers.enable(2);                                   // 切り口は、右の絵にだけ写す

// ---- 写る範囲：8つの角を求め、枠と、薄い面で見せる ----
const range = new THREE.Frustum();                       // 範囲を囲む6つの平面
const guide = new THREE.Group();
scene.add(guide);
renderer.localClippingEnabled = true;
const tint = (color, opacity, planes) => new THREE.MeshBasicMaterial({
  color, opacity, transparent: opacity < 1, depthWrite: opacity === 1, side: THREE.DoubleSide,
  clippingPlanes: planes || [new THREE.Plane(UP, 0)],    // 平面の裏側は描かない。既定は床より下
});
const corners = Array.from({ length: 8 }, () => new THREE.Vector3());   // 0〜3が手前、4〜7が奥
const EDGES = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7]];
const rods = EDGES.map((_, i) => {
  return put(guide, rodShape(0.026), tint(i < 4 ? NEAR : FAR, 1), 0, 0, 0);
});
const points = new THREE.BufferAttribute(new Float32Array(24), 3);
function face(color, opacity, index) {
  const shape = new THREE.BufferGeometry().setAttribute('position', points).setIndex(index);
  put(guide, shape, tint(color, opacity), 0, 0, 0).frustumCulled = false;
}
face(NEAR, 0.3, [0, 1, 2, 0, 2, 3]);
face(FAR, 0.22, [4, 5, 6, 4, 6, 7]);
face(FAR, 0.07, [0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]);
const sheetShape = new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2);
put(guide, sheetShape, tint(FAR, 0.16, range.planes), 0, 0.004, 0);   // 床のうち、写る所
guide.traverse((o) => { o.castShadow = o.receiveShadow = false; });
const rearWindow = lighthouse.children.at(-1);           // 切り口に、裏の窓を写さない
for (const part of [rig, tripod, guide, rearWindow]) part.traverse((o) => o.layers.set(1));
camera.layers.enable(1);                                 // これらは、左の絵にだけ写す

const toScreen = new THREE.Matrix4();
function outline() {
  const xy = [[-1, -1], [1, -1], [1, 1], [-1, 1]];       // 画面の四隅
  corners.forEach((corner, i) => {                       // 画面の位置を、場面の中の位置に戻す
    corner.set(...xy[i % 4], i < 4 ? -1 : 1).unproject(shot);
    points.setXYZ(i, ...corner);
  });
  points.needsUpdate = true;
  EDGES.forEach(([a, b], i) => stretch(rods[i], corners[a], corners[b]));
  toScreen.multiplyMatrices(shot.projectionMatrix, shot.matrixWorldInverse);
  range.setFromProjectionMatrix(toScreen);
}

// ---- 1枚の画面に、2つの絵を並べる。狭い画面では、空いている右下に重ねる ----
const second = makeFilm();
films.push(second);
const isWide = () => innerWidth >= 560;
function panels() {
  const W = innerWidth, H = innerHeight, wide = isWide(), half = Math.round(H * 0.46);
  const w = wide ? Math.round(W * 0.4) : half, h = wide ? H : half;   // 撮った絵の大きさ
  return [
    { film: main, eye: camera, x: 0, y: 0, w: wide ? W - w : W, h: H },
    { film: second, eye: shot, x: W - w, y: H - h, w, h },
  ];
}
function tag(css, text = '') {
  const el = document.createElement('div');
  el.style.cssText = `position:fixed; left:0; top:0; pointer-events:none; white-space:nowrap;
    padding:2px 8px; border-radius:8px; background:rgba(255,255,255,0.84);
    font:12px/1.6 system-ui, sans-serif; color:#20282b; ${css}`;
  el.textContent = text;
  document.body.append(el);
  return el;
}
const titles = [tag('', '外から見た絵'), tag('', isWide() ? 'カメラで撮った絵' : '撮った絵')];
const split = tag('padding:0; border-radius:0; background:none; outline:2px solid #fff');
const nearTag = tag(`border:1.5px solid ${NEAR}`), farTag = tag(`border:1.5px solid ${FAR}`);
const middle = new THREE.Vector3(), { clamp } = THREE.MathUtils;
const taken = [];                                        // 避ける物の、横と縦の位置、幅の半分
function onPanel(point, { w, h }) {
  point.project(camera);
  return [(point.x + 1) / 2 * w, (1 - point.y) / 2 * h];
}
function place(el, from, to, rate, lowest, panel) {      // 枠の上の辺の、途中にラベルを置く
  middle.copy(from).lerp(to, rate);
  middle.y = Math.max(middle.y, lowest);
  const [x, y] = onPanel(middle, panel), left = clamp(x, 64, panel.w - 64);
  let down = clamp(y, 66, panel.h);
  for (const [at, top, half] of taken) {                 // 灯台の先や、ほかのラベルの上へ逃がす
    if (Math.abs(at - left) < half + 54) down = Math.min(down, top - 27);
  }
  taken.push([left, down, 54]);
  el.style.transform = `translate(${left}px, ${down}px) translate(-50%, -130%)`;
}
draw = () => {
  const list = panels(), ratio = renderer.getPixelRatio();
  for (const { film, eye, w, h } of list) {
    // 枠の形が変わったら、縦横比を合わせる。eye.aspectは、重ね描きのsetViewOffsetが
    // 画素数に丸めた比へ書き換えるので、比べる相手には使わない
    if (film.shape !== w / h) {
      film.shape = eye.aspect = w / h;
      eye.updateProjectionMatrix();
      outline();
      redraw();
    }
    eye.updateMatrixWorld();
    if (!film.seen.equals(eye.matrixWorld)) film.count = 0;
  }
  const before = main.count + second.count;
  for (const { film, eye, w, h } of list) {
    shoot(film, eye, Math.round(w * ratio), Math.round(h * ratio));
  }
  if (main.count + second.count === before) return;      // 重ね終わったら、画面はそのまま残す
  renderer.setScissorTest(true);
  list.forEach(({ film, x, y, w, h }, i) => {
    renderer.setViewport(x, innerHeight - y - h, w, h);  // WebGLの縦の位置は、下から測る
    renderer.setScissor(x, innerHeight - y - h, w, h);
    show(film);
    titles[i].style.transform = `translate(${x + 10}px, ${y + 10}px)`;
  });
  renderer.setScissorTest(false);
  split.style.inset = `${list[1].y}px 0 0 ${list[1].x}px`;
  const [x, y] = onPanel(middle.set(0, 4.2, 0), list[0]);   // 灯台の先
  taken.splice(0, taken.length, [x, y + 31, 18]);
  place(nearTag, corners[3], corners[2], 0.2, EYE + 0.5, list[0]);   // カメラの模型より上に出す
  place(farTag, corners[7], corners[6], 0.75, 0, list[0]);
};

// ---- 外から見る位置：枠が縦長なほど離れる。狭い画面では、右下を空けて上へ寄せる ----
const [least, rate, center] = isWide() ? [23.5, 25.5, [0, 1.8, 1.7]] : [30.8, 28, [0.1, -1, 1]];
const { w: across, h: tall } = panels()[0];
Object.assign(view, { r: Math.max(least, rate * tall / across), theta: 0.65, phi: 1.13 });
view.target.set(...center);
camera.fov = 28;
placeCamera();

// ---- 操作：画角・距離・手前と奥の限界を変える ----
listen({ fov: 45, distance: 6.5, near: 2, far: 10 }, (p) => {
  shot.fov = p.fov;                                      // 画角（縦の角度）
  shot.near = p.near;                                    // これより手前は写らない
  shot.far = p.far;                                      // これより奥は写らない
  shot.updateProjectionMatrix();                         // 上の値を変えたら、必ず呼ぶ
  shot.position.set(0, EYE, p.distance);
  shot.lookAt(0, LOOK, 0);
  shot.updateMatrixWorld();
  rig.position.copy(shot.position);
  rig.quaternion.copy(shot.quaternion);
  tripod.position.z = p.distance;
  inner.visible = p.near > p.distance - 1.4;             // 手前の限界が、灯台に届いたときだけ
  nearTag.textContent = `手前の限界 ${p.near.toFixed(1)}`;
  farTag.textContent = `奥の限界 ${p.far.toFixed(1)}`;
  outline();
  redraw();
});

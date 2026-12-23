import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ---- 視点の操作：カメラと、操作を受け取る要素を渡す ----
camera.fov = 58;                                         // 灯台の全体が入る画角
camera.position.set(2.55, 3.35, 4.25);
const controls = new OrbitControls(camera, canvas), { target } = controls;
target.set(0, 1.75, 0);                                  // 回る中心。灯台の真ん中の高さ
controls.cursor.copy(target);
controls.maxTargetRadius = 1.5;                          // 平行移動で、中心をずらせる長さ
controls.listenToKeyEvents(canvas);                      // 矢印キーで動かす。Shift付きで回転
controls.saveState();                                    // いまの位置を覚える。2回押すと戻る
canvas.addEventListener('dblclick', () => {
  const smooth = controls.enableDamping;
  controls.enableDamping = false;                        // 慣性を切って進めると、残りが消える
  controls.update(0);
  controls.enableDamping = smooth;
  controls.reset();
});
// ページの中に置くので、指の縦の動きと、1回押すまでのホイールは、ページの移動に使う
canvas.style.touchAction = 'pan-y';
controls.enableZoom = false;
canvas.addEventListener('pointerdown', () => { controls.enableZoom = true; });
canvas.addEventListener('pointerleave', () => { controls.enableZoom = false; });
canvas.setAttribute('aria-label',
  '灯台と、カメラの動ける範囲。矢印キーで平行に動かし、Shiftと一緒なら回す');

// ---- 外から見た絵にだけ写す物：カメラの模型・距離の範囲の棒・角度の範囲の面 ----
const rig = new THREE.Group(), rail = new THREE.Group(), range = new THREE.Group();
put(rig, box(0.7, 0.46, 0.34), paint.iron, 0, 0, 0.36);
put(rig, box(0.72, 0.1, 0.36), paint.brass, 0, 0.24, 0.36);
put(rig, box(0.22, 0.14, 0.24), paint.iron, 0, 0.34, 0.36);
put(rig, drum(0.17, 0.17, 0.22).rotateX(Math.PI / 2), paint.iron, 0, 0, 0.1);
put(rig, new THREE.TorusGeometry(0.17, 0.02, 12, 64), paint.brass, 0, 0, 0);
put(rig, new THREE.SphereGeometry(0.14, 32, 16).scale(1, 1, 0.4), paint.pane, 0, 0, 0);
const orange = new THREE.MeshBasicMaterial({ color: 0xc9762b });
const green = new THREE.MeshBasicMaterial({ color: 0x1f7a72 });
const ball = new THREE.SphereGeometry(0.11, 24, 16), line = hoop(1, 0.004);
const rod = put(rail, drum(0.028, 0.028, 1).rotateX(Math.PI / 2), orange, 0, 0, 0);
const [nearEnd, farEnd] = [0, 1].map(() => put(rail, ball, orange, 0, 0, 0));
const [upper, lower] = [0, 1].map(() => put(range, line, green, 0, 0, 0));
// 横に回したときの、カメラの通り道。限界の輪と重なっても見えるように、少し太くする
const lap = put(range, hoop(1, 0.0055), orange, 0, 0, 0);
function placeRing(ring, angle) {                        // 縦の角度は、真上が0度、真横が90度
  ring.position.y = Math.cos(angle);
  ring.scale.setScalar(Math.max(0.01, Math.sin(angle)));
}
// ガラスの面：縁ほど明るく、真ん中は透ける。中の灯台が、かすまない
const globe = put(range, new THREE.BufferGeometry(), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: `varying vec3 vFace, vEye;
    void main() {
      vec4 seen = modelViewMatrix * vec4(position, 1.0);
      vFace = normalMatrix * normal;
      vEye = -seen.xyz;
      gl_Position = projectionMatrix * seen;
    }`,
  fragmentShader: `varying vec3 vFace, vEye;
    void main() {
      float edge = 1.0 - abs(dot(normalize(vFace), normalize(vEye)));
      gl_FragColor = vec4(vec3(1.2), 0.04 + 0.5 * pow(edge, 3.0));
    }`,
}), 0, 0, 0);
for (const group of [rig, rail, range]) {
  scene.add(group);
  group.traverse((part) => { part.layers.set(1); part.castShadow = false; });
}

// ---- 2つの絵を並べる。狭い画面では、上下に分ける ----
moving = false;                                          // 視点か値が変わったときだけ、描き直す
const eye = camera.clone(), watcher = new THREE.PerspectiveCamera(16);
watcher.layers.enable(1);
function pane(film, from) {                              // 1つの絵の、画像・カメラ・題の札
  const frame = document.createElement('div'), label = document.createElement('span');
  frame.style.cssText = 'position:fixed; outline:1px solid #fff; pointer-events:none';
  label.style.cssText = `display:inline-block; margin:10px; padding:3px 10px; border-radius:8px;
    font:12px/1.6 system-ui, sans-serif; font-variant-numeric:tabular-nums; white-space:nowrap;
    color:#20282b; background:rgba(255,255,255,0.84)`;
  frame.append(label);
  document.body.append(frame);
  return { film, from, frame, label, area: [0, 0, 1, 1] };
}
films.push(makeFilm());
const inside = pane(main, eye), outside = pane(films[1], watcher);
inside.label.textContent = 'カメラから見た絵';
function place(one, x, y, w, h) {                        // 縦の位置は、WebGLと同じく下から測る
  one.area = [x, y, w, h];
  const css = { left: `${x}px`, bottom: `${y}px`, width: `${w}px`, height: `${h}px` };
  Object.assign(one.frame.style, css);
}
function layout() {
  const W = innerWidth, H = innerHeight, wide = W > 560;
  const w = wide ? Math.round(W * 0.38) : W, h = wide ? H : Math.round(H / 2);
  if (wide) { place(inside, 0, 0, w, H); place(outside, w, 0, W - w, H); }
  else { place(inside, 0, H - h, W, h); place(outside, 0, 0, W, H - h); }
  follow();
}
// 外から見るカメラは、範囲のどこへ動いても、カメラの模型が枠に入る所に置く
function placeWatcher() {
  const [, , across, tall] = outside.area, far = controls.maxDistance;
  const reach = far + target.distanceTo(controls.cursor);          // 中心をずらした分も足す
  const under = Math.max(0, -Math.cos(controls.maxPolarAngle));    // 真横より下へ回れる深さ
  const middle = 1.75 + reach * (0.3 - under * 0.5);
  const back = reach * Math.max(7.2 + under * 3.6, 8.4 * tall / across);
  watcher.position.setFromSphericalCoords(back, 1.2, -0.6).y += middle;
  watcher.lookAt(0, middle, 0);
  rig.scale.setScalar(far * 0.265);                      // 模型は、枠に合わせた大きさで見せる
}
window.addEventListener('resize', layout);
draw = () => {
  const ratio = renderer.getPixelRatio(), counts = () => films[0].count + films[1].count;
  const before = counts();
  for (const { film, from, area: [, , w, h] } of [inside, outside]) {
    from.updateMatrixWorld();
    shoot(film, from, Math.round(w * ratio), Math.round(h * ratio));
  }
  if (counts() === before) return;                       // 重ね終わったら、画面はそのまま残す
  renderer.setScissorTest(true);
  for (const { film, area } of [inside, outside]) {
    renderer.setViewport(...area);
    renderer.setScissor(...area);
    show(film);
  }
  renderer.setScissorTest(false);
};

// ---- カメラが動いたら、2つの絵を直す ----
function follow() {
  const away = controls.getDistance(), down = controls.getPolarAngle();
  for (const copy of [eye, rig, rail]) copy.quaternion.copy(camera.quaternion);
  for (const copy of [eye, rig]) copy.position.copy(camera.position);
  for (const group of [rail, range]) group.position.copy(target);
  range.scale.setScalar(away);                           // カメラは、このガラスの面の上を動く
  placeRing(lap, down);
  placeWatcher();
  outside.label.textContent = `外から見た絵　距離 ${away.toFixed(1)}　`
    + `縦の角度 ${Math.round(THREE.MathUtils.radToDeg(down))}度`;
  redraw();
}

// ---- 1枚ごとに、前の1枚から経過した秒数を渡して進める ----
let last = 0, turned = 0;
onFrame.push(() => {
  controls.update(clock - last);                         // 慣性と自動回転の、1枚分
  last = clock;
  // 慣性の残りが1000分の1より小さくなったら、絵を直さずに重ね続けて、細部を出す
  const moved = eye.position.distanceTo(camera.position);
  const spun = eye.quaternion.angleTo(camera.quaternion);
  if (moved > 0.001 || spun > 0.001) follow();
});

listen({
  damping: true, auto: false, speed: 2, near: 3.6, far: 6.4, top: 30, bottom: 90, turn: 0,
}, (p) => {
  const [top, bottom, step] = [p.top, p.bottom, p.turn - turned].map(THREE.MathUtils.degToRad);
  controls.enableDamping = p.damping;
  controls.autoRotate = p.auto;
  controls.autoRotateSpeed = p.speed;                    // 60をこの値で割ると、1周にかかる秒数
  controls.minDistance = p.near;
  controls.maxDistance = p.far;
  controls.minPolarAngle = top;
  controls.maxPolarAngle = bottom;
  // ボタンで足された角度だけ、中心のまわりを回す
  camera.position.sub(target).applyAxisAngle(camera.up, step).add(target);
  turned = p.turn;
  controls.update(0);                                    // カメラの向きと範囲を、すぐに反映する
  // 範囲の見た目を、値に合わせる
  placeRing(upper, top);
  placeRing(lower, bottom);
  globe.geometry.dispose();
  globe.geometry = new THREE.SphereGeometry(1, 96, 48, 0, Math.PI * 2, top, bottom - top);
  rod.scale.z = p.far - p.near;
  rod.position.z = (p.near + p.far) / 2;
  nearEnd.position.z = p.near;
  farEnd.position.z = p.far;
  layout();
});

// ---- 桟橋：板を並べ、係船柱とロープを、手前から奥まで続ける ----
moving = false;                                          // 値や視点が変わったときだけ、描き直す
const pier = new THREE.Group();
pier.position.set(2.35, 0, 0);
pier.rotation.y = 0.3;
scene.add(pier);
const PLANKS = 46, at = new THREE.Matrix4(), tone = new THREE.Color();
const planks = new THREE.InstancedMesh(box(1.5, 0.07, 0.3), paint.wood, PLANKS);
for (let i = 0; i < PLANKS; i++) {                       // 板ごとに、向き・傾き・濃さを変える
  at.makeRotationY((i * 7 % 5 < 2 ? Math.PI : 0) + Math.sin(i * 12.9) * 0.012);
  planks.setMatrixAt(i, at.setPosition(0, 0.5, 6 - i * 0.33));
  planks.setColorAt(i, tone.setScalar(0.8 + 0.4 * Math.sin(i * 5.3) ** 2));
}
planks.castShadow = planks.receiveShadow = true;
pier.add(planks);
const POSTS = [4.4, 1.5, -1.4, -4.3, -7.2];              // 係船柱を立てる所
for (const z of POSTS) {
  for (const x of [-0.6, 0.6]) put(pier, drum(0.09, 0.09, 0.5), paint.wood, x, 0.25, z);
  put(pier, drum(0.17, 0.2, 0.05), paint.iron, -0.55, 0.56, z);
  put(pier, drum(0.1, 0.12, 0.26), paint.iron, -0.55, 0.68, z);
  put(pier, drum(0.17, 0.16, 0.1, 0.04), paint.iron, -0.55, 0.85, z);
}
const rope = new MeshStandardMaterial({ color: 0xd9c7a0, roughness: 0.95 });
for (let i = 1; i < POSTS.length; i++) {
  const sag = [];
  for (let t = 0; t <= 1; t += 1 / 16) {                 // 真ん中が、いちばん下がる
    const z = POSTS[i - 1] + (POSTS[i] - POSTS[i - 1]) * t;
    sag.push(new Vector3(-0.55, 0.74 - 0.75 * t * (1 - t), z));
  }
  const curve = new THREE.CatmullRomCurve3(sag);
  put(pier, new THREE.TubeGeometry(curve, 48, 0.028, 10), rope, 0, 0, 0);
}

// 浮き：手前と奥に1つずつ
function buoy(x, z, size) {
  const body = new THREE.Group();
  body.position.set(x, 0, z);
  body.scale.setScalar(size);
  scene.add(body);
  put(body, drum(0.42, 0.34, 0.3, 0.05), paint.red, 0, 0.15, 0);
  put(body, drum(0.13, 0.32, 0.6, 0.02), paint.white, 0, 0.6, 0);
  put(body, drum(0.16, 0.16, 0.06), paint.iron, 0, 0.93, 0);
  put(body, new THREE.SphereGeometry(0.1, 32, 24), paint.lamp, 0, 1.05, 0);
  return body;
}
const front = buoy(-1.95, 3.1, 1.1), rear = buoy(-4.1, -6, 1.2);
lighthouse.position.x = -0.6;

// ---- レンズのぼけ：カメラを、レンズの円の中で少しずつずらしながら重ねる ----
const lens = { focus: 9, open: 0.3 };                    // ピントの合う距離と、レンズの直径
const slide = new THREE.Vector2();                       // レンズの中でずらす量。右と上が正
onLayer.push((n) => {
  placeCamera();                                         // まず、ずらす前の位置に戻す
  // レンズの円の中に、らせん状に並べた点を使う。番号は11ずつ飛ばし、途中の枚数でも偏らせない
  const k = n * 11 % STILL, a = k * 2.39996;
  const r = lens.open / 2 * Math.sqrt((k + 0.5) / STILL);
  slide.set(Math.cos(a) * r, Math.sin(a) * r);
  camera.translateX(slide.x);                            // 向きは変えず、右と上へ動かす
  camera.translateY(slide.y);
});
// 描く直前に、ピントの合う距離の物がずれた分だけ、絵を戻す。その距離の物は、同じ位置に重なる
scene.onBeforeRender = () => {
  const { fullWidth: w, fullHeight: h, offsetX: x, offsetY: y } = camera.view;
  const rate = h / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / lens.focus;
  camera.setViewOffset(w, h, x - slide.x * rate, y + slide.y * rate, w, h);
};
if (!SLOW) LAYERS = 8;                                   // 重ねる枚数が多いほど、ぼけがなめらか

// ---- 名前のラベル：カメラからの奥行きと、ぼけの大きさ ----
// 名前、物、ラベルの位置（横が0なら物の上、ほかは物の右）、奥行きを測る高さ
const marks = [
  ['手前の浮き', front, 0.55, 0.12, 0.6], ['灯台', lighthouse, 0.7, 3.75, 1.9],
  ['奥の浮き', rear, 0, 1.15, 0.6],
];
const cards = marks.map(() => {
  const el = document.createElement('div');
  el.style.cssText = `position:fixed; left:0; top:0; pointer-events:none; white-space:nowrap;
    padding:3px 9px; border-radius:8px; background:rgba(255,255,255,0.84);
    font:12px/1.6 system-ui, sans-serif; color:#20282b`;
  document.body.append(el);
  return el;
});
const point = new THREE.Vector3();
function label() {
  const zoomed = innerHeight / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  marks.forEach(([name, object, x, y, middle], i) => {
    object.localToWorld(point.set(0, middle, 0)).applyMatrix4(camera.matrixWorldInverse);
    const far = -point.z;                                // カメラから見た奥行き
    const blur = lens.open * Math.abs(1 / far - 1 / lens.focus) * zoomed;   // ぼけの直径
    cards[i].innerHTML = `<b>${name}</b> ${far.toFixed(1)}<br>ぼけ ${blur.toFixed(0)}px`;
    object.localToWorld(point.set(x, y, 0)).project(camera);
    const wide = cards[i].offsetWidth, down = (1 - point.y) / 2 * innerHeight;
    const left = (point.x + 1) / 2 * innerWidth - (x ? 0 : wide / 2);
    const inside = Math.max(4, Math.min(left, innerWidth - wide - 4));   // 横は、枠の中に収める
    const rise = x ? -50 : -125;                         // 上げる量。ラベルの高さに対する割合
    cards[i].style.transform = `translate(${inside}px, ${down}px) translateY(${rise}%)`;
  });
}
const drawLayers = draw;
draw = () => {
  camera.updateMatrixWorld();
  if (!main.seen.equals(camera.matrixWorld)) redraw();   // 視点が動いたら、最初から重ね直す
  const before = main.count;
  drawLayers();
  placeCamera();                                         // レンズの中でずらした分を、元に戻す
  camera.updateMatrixWorld();
  if (main.count !== before) label();                    // 重ね終わったら、ラベルもそのまま残す
};

// ---- 操作：ピントの合う距離と、レンズの直径を変える ----
Object.assign(view, { r: 9, theta: 0.12, phi: 1.44 });
view.target.set(innerWidth < innerHeight ? -1.2 : 0.2, 1.5, 0);   // 縦長なら、左へ寄せる
camera.fov = 38;
camera.updateProjectionMatrix();
placeCamera();
listen(lens, redraw);

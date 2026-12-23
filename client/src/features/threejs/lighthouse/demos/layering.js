// ---- 重ねる枚数だけを変えた絵を、3つ並べる：1枚・4枚・たくさん ----
moving = false;
relight({ key: 1.9, rim: 0.8, room: 0.5 });
renderer.toneMappingExposure = 0.75;
lighthouse.rotation.y = 1.8;                             // 入口を手前に向ける
paint.wood.clearcoat = 0;                                // 台座のつやを抑え、影だけを見比べる
paint.wood.envMapIntensity = 0.4;
// 手すりへ寄るか・見る位置をずらすか・照明をずらすか
const params = { near: false, eye: true, light: true };
const FAR = { r: 15.4, theta: 2.08, phi: 1.04 }, NEAR = { r: 3.4, theta: 2.05, phi: 1.2 };
if (innerWidth < 600) FAR.r *= 1.45;                     // 幅の狭い画面では、離れて見る
view.minR = 1.5;
camera.fov = 30;
let nearNow = null;
listen(params, ({ near }) => {
  if (near !== nearNow) {
    nearNow = near;
    Object.assign(view, near ? NEAR : FAR);
    view.target.set(near ? 0 : 1, near ? RAIL + 0.2 : 0.95, near ? 0 : -0.6);
    placeCamera();
  }
  redraw();
});

// 縁のはっきりした影では、物の足もとに光のすき間が見える。影のずらし（bias）を切って、ふさぐ
for (const { light } of [...LAMPS, dome]) {
  Object.assign(light.shadow, { bias: 0, normalBias: 0 });
}
// 1枚ごとの影のぼかしを切って、重ねたことによる変化だけを見せる
onLayer.push(() => {
  for (const { light, panel } of LAMPS) {
    light.shadow.radius = 0;
    if (!params.light) light.position.copy(panel.position);
  }
  dome.light.shadow.radius = 0;
  if (!params.light) dome.light.position.set(1, 12, 2);
});
// 1画素の中のずらし方は、操作で切れるようにする
const eye = camera.clone(), shift = eye.setViewOffset;
eye.setViewOffset = (w, h, x, y) => {
  if (params.eye) shift.call(eye, w, h, x, y, w, h);
};

const columns = [1, 4, STILL].map((goal) => {
  const film = makeFilm(), tag = document.createElement('div');
  film.layer.samples = 0;                                // GPUの輪郭の処理も切る
  tag.style.cssText = 'position:absolute;top:10px;padding:4px 10px;border-radius:8px;'
    + 'background:rgba(255,255,255,.85);color:#27343a;font:12px/1.6 system-ui,sans-serif;'
    + 'pointer-events:none';
  document.body.append(tag);
  films.push(film);
  return { goal, film, tag };
});
const GAP = 3;
canvas.style.background = '#fff';                        // 列の間は、白い線に見せる
let last = '';
draw = () => {
  camera.updateMatrixWorld();
  const now = [...camera.matrixWorld.elements, canvas.width, canvas.height].join();
  if (now !== last) { last = now; redraw(); }            // 視点か大きさが変わったら、重ね直す
  const rest = columns.filter(({ goal, film }) => film.count < goal);
  if (!rest.length) return;                              // 重ね終わったら、画面はそのまま残す

  const w = Math.floor((innerWidth - GAP * 2) / 3), ratio = renderer.getPixelRatio();
  eye.copy(camera);
  eye.aspect = w / innerHeight;
  eye.updateProjectionMatrix();
  const step = LAYERS;                                   // 1回に重ねる枚数。端末の速さで変わる
  for (const { goal, film } of rest) {
    LAYERS = Math.min(step, goal - film.count);
    shoot(film, eye, Math.round(w * ratio), Math.round(innerHeight * ratio));
  }
  LAYERS = step;
  // 画面は描くたびに消えるので、描き終わった列も並べ直す
  renderer.setScissorTest(true);
  columns.forEach(({ film, tag }, i) => {
    const x = Math.round(i * (innerWidth - w) / 2);
    renderer.setViewport(x, 0, w, innerHeight);
    renderer.setScissor(x, 0, w, innerHeight);
    show(film);
    tag.style.left = x + 10 + 'px';
    tag.textContent = `${film.count}枚`;
  });
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, innerWidth, innerHeight);
};

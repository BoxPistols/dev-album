// ---- 灯台を3基並べる：大きい灯台の左右に、小さい写しを置く ----
moving = false;                                          // 値や視点が変わったときだけ、描き直す
const green = paint.red.clone();
green.color.set(0x2f6656);
for (const [side, coat] of [[-1, green], [1, paint.red]]) {
  const small = lighthouse.clone();
  small.scale.setScalar(0.62);
  small.position.set(side * 2.72, 0, 0.35);
  small.rotation.y = side * -0.6;
  small.traverse((part) => {                             // 縞と屋根の色を、そろえて塗り替える
    if (part.material === paint.red || part.material === paint.roof) part.material = coat;
  });
  scene.add(small);
}

// ---- 全体を収める距離：縦と横のそれぞれで求め、遠いほうを使う ----
const WIDE = 8, TALL = 5.2;                              // 必ず写す範囲の、横と縦の長さ
camera.fov = 30;
// 1だけ離れたときに見える、高さの半分
const slope = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
function fitDistance(aspect) {
  const forHeight = TALL / 2 / slope;                    // 縦が収まる距離
  const forWidth = WIDE / 2 / slope / aspect;            // 横が収まる距離。縦長ほど、遠くなる
  return Math.max(forHeight, forWidth);
}

// ---- 画面：幅を変えられる箱。この中にcanvasを移す ----
const desk = document.createElement('div'), monitor = document.createElement('div');
const range = document.createElement('div'), note = document.createElement('p');
desk.style.cssText = `position:fixed; inset:0; background:#e4e9ea; color:#20282b;
  display:flex; flex-direction:column; align-items:center; justify-content:center; gap:10px`;
monitor.style.cssText = `position:relative; flex:none; box-sizing:content-box; overflow:hidden;
  border:7px solid #20282b; border-radius:16px; box-shadow:0 8px 24px rgba(32,40,43,0.18)`;
// 必ず写す範囲の点線
range.style.cssText = `position:absolute; inset:0; margin:auto; box-sizing:border-box;
  border:1.5px dashed rgba(32,40,43,0.55); pointer-events:none`;
note.style.cssText = `margin:0; padding:0 12px; text-align:center;
  font:13px/1.6 system-ui, sans-serif; font-variant-numeric:tabular-nums`;
document.body.append(desk);
desk.append(monitor, note);
monitor.append(canvas, range);
canvas.setAttribute('aria-label',
  '幅を変えられる画面に写した、3基の灯台。矢印キーで視点を少し回す');
Object.assign(view, { theta: 0.12, phi: 1.37 });
view.target.set(0, 1.88, 0);
// 距離は計算で決めるので、ホイールは、押した後もページの移動に使う
canvas.addEventListener('pointerdown', () => { wheelOn = false; });
// 必ず写す範囲は、正面から見た大きさで決めてある。視点は、3基がその中に収まる角度だけ回せる
onFrame.push(() => {
  view.theta = THREE.MathUtils.clamp(view.theta, -0.15, 0.15);
  view.phi = THREE.MathUtils.clamp(view.phi, 1.3, 1.5);
  placeCamera();
});

// 画面の幅（%）・縦横比を更新するか・全体を収めるか
const params = { width: 50, update: true, fit: true };
const FIRST = 0.75;                                      // カメラの値を決めたときの、画面の幅
let aspect = 1;                                          // カメラの縦横比
function layout() {
  const full = innerWidth - 38, tall = Math.round(Math.min(innerHeight - 80, innerWidth * 0.8));
  const wide = Math.round(full * params.width / 100), first = full * FIRST / tall;
  monitor.style.width = `${wide}px`;
  monitor.style.height = `${tall}px`;
  renderer.setSize(wide, tall);                          // 描く大きさを、箱に合わせる
  aspect = params.update ? wide / tall : first;          // 更新しないと、決めたときの値が残る
  view.r = view.minR = view.maxR = fitDistance(params.fit ? aspect : first);
  placeCamera();
  const seen = 2 * slope * view.r;                       // 灯台の位置で見える、縦の長さ
  range.style.width = `${WIDE / seen / aspect * 100}%`;
  range.style.height = `${TALL / seen * 100}%`;
  const stretch = wide / tall / aspect;
  note.innerHTML = `画面 ${wide}×${tall}（縦横比 <b>${(wide / tall).toFixed(2)}</b>）　`
    + `camera.aspect <b>${aspect.toFixed(2)}</b>　`
    + `絵の横の伸び <b>${stretch.toFixed(2)}倍</b>`;
  redraw();
}
window.addEventListener('resize', layout);               // 土台の処理の後に呼ばれる
listen(params, layout);

// カメラの縦横比で描いた絵を、画面いっぱいに広げる。比が違うと、その分だけ伸び縮みする
draw = () => {
  camera.updateMatrixWorld();
  renderer.getDrawingBufferSize(pixels);
  const before = main.count;
  shoot(main, camera, Math.round(pixels.y * aspect), pixels.y);
  if (main.count !== before) show(main);
};

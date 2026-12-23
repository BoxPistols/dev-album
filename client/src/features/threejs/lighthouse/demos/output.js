// ---- 同じ灯台を2枚の絵に描き、左に基準の設定、右に選んだ設定を並べる ----
moving = false;
Object.assign(view, { theta: -0.3, phi: 1.3, minR: 1.5 });
camera.fov = 30;
camera.updateProjectionMatrix();
lighthouse.rotation.y = -0.85;                           // 入口を手前に向ける
relight({ key: 2.6, rim: 1, room: 0.6 });                // 強い日差し。白い壁は、1を超える
paint.lamp.emissiveIntensity = 4;

const { NoToneMapping, ReinhardToneMapping, ACESFilmicToneMapping, AgXToneMapping } = THREE;
const TONES = [NoToneMapping, ReinhardToneMapping, ACESFilmicToneMapping, AgXToneMapping];
const base = { ratio: sharp, smooth: true, shadow: true, tone: 2, exposure: 0.5 };
// 右は、何も設定しないレンダラーから始める
const params = { ratio: 1, smooth: false, shadow: false, tone: 0, exposure: 1, look: 0 };

// 見る所：カメラの距離・見る高さと、拡大する点（軸からの遠さ・高さ）
const LOOKS = [
  { r: 10.6, y: 2.05, at: [0.57, RAIL + 0.2] },          // 全体
  { r: 3.6, y: RAIL + 0.34, at: [0.62, RAIL - 0.02] },   // 手すり
  { r: 1.9, y: RAIL + 0.34, at: [0.3, RAIL + 0.45] },    // 灯室
  { r: 4.4, y: 1.7, at: [slim(3), FOOT + STEP * 3] },    // しま模様の縁
];

// ---- 右の絵：重ね描きの部品が輪郭に掛ける処理を外して、設定だけの見え方にする ----
const plain = camera.clone();
plain.setViewOffset = () => {};                          // 見る位置を、1画素の中でずらさない
const chosen = makeFilm();
films.push(chosen);
function take(film, eye, { ratio, shadow }) {
  for (const { light } of [...LAMPS, dome]) light.castShadow = shadow;
  shoot(film, eye, Math.round(innerWidth * ratio), Math.round(innerHeight * ratio));
}

// ---- 絵の一部を、画素の四角が見えるまで拡大する ----
const SPAN = 24, GAP = 12;                               // 拡大する範囲と、余白
const SIZE = Math.min(144, innerWidth * 0.27);           // 拡大して表示する大きさ
const part = {
  map: { value: null }, count: { value: 1 },
  at: { value: new Vector2() }, span: { value: new Vector2() },
};
const enlarge = sheet(part, `uniform sampler2D map; uniform float count; uniform vec2 at, span;
  varying vec2 vUv;
  void main() {
    vec2 place = at + (vUv - 0.5) * span;
    ivec2 pixel = ivec2(place * vec2(textureSize(map, 0)));   // 隣と混ぜずに、1画素を読む
    gl_FragColor = vec4(texelFetch(map, pixel, 0).rgb / count, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`);
// 画面の半分に絵を、その隅に拡大した絵を描く
function paste(film, { tone, exposure }, x, partX) {
  renderer.toneMapping = TONES[tone];
  renderer.toneMappingExposure = exposure;
  renderer.setScissorTest(true);
  renderer.setScissor(x, 0, innerWidth / 2, innerHeight);
  show(film);
  part.map.value = film.sum.texture;
  part.count.value = film.count;
  renderer.setScissor(partX, GAP, SIZE, SIZE);
  renderer.setViewport(partX, GAP, SIZE, SIZE);
  renderer.render(enlarge, flat);
  renderer.setViewport(0, 0, innerWidth, innerHeight);
  renderer.setScissorTest(false);
}

// ---- 画面に重ねる印：境目の線・拡大する所の枠・拡大した絵の枠・名前と画素の数 ----
function mark(css) {
  const tag = document.createElement('div');
  tag.style.cssText = 'position:absolute;pointer-events:none;box-sizing:border-box;' + css;
  return document.body.appendChild(tag);
}
const CARD = `top:${GAP}px;padding:4px 10px;border-radius:8px;background:rgba(255,255,255,.85);`
  + 'color:#27343a;font:12px/1.6 system-ui,sans-serif;white-space:pre-line;';
const FRAME = `bottom:${GAP}px;width:${SIZE}px;height:${SIZE}px;border:2px solid #fff;`
  + 'outline:1px solid #27343a;';
mark('top:0;bottom:0;left:50%;width:2px;margin-left:-1px;background:#fff;');
mark(FRAME + `left:${GAP}px;`);
mark(FRAME + `right:${GAP}px;`);
const aimed = mark(`width:${SPAN}px;height:${SPAN}px;border:1.5px solid #fff;`
  + 'outline:1px solid #27343a;');
const cards = [mark(CARD + `left:${GAP}px;`), mark(CARD + `right:${GAP}px;`)];

let lookNow = -1, drawn = '', stale = true;
listen(params, ({ look, ratio, smooth, shadow }) => {
  if (look !== lookNow) {
    lookNow = look;
    view.r = LOOKS[look].r;
    view.target.set(0, LOOKS[look].y, 0);
    placeCamera();
  }
  const next = [ratio, smooth, shadow].join();
  if (next !== drawn) {                                  // 場面から描き直すのは、右の絵だけ
    drawn = next;
    // antialias: trueと同じ処理。1画素の中の4か所で、形に当たるかを調べる
    chosen.layer.samples = smooth ? 4 : 0;
    chosen.layer.dispose();
    chosen.count = 0;
  }
  stale = true;                                          // 式と露出は、重ねた絵に掛け直すだけ
});
const point = new Vector3();
let last = '';
draw = () => {
  camera.updateMatrixWorld();
  const now = [...camera.matrixWorld.elements, canvas.width, canvas.height].join();
  if (now !== last) { last = now; redraw(); }            // 視点か大きさが変わったら、重ね直す
  // 重ね終わっていて、設定も変わらなければ、画面をそのまま残す
  if (!stale && films.every(({ count }) => count === STILL)) return;
  stale = false;
  plain.copy(camera);
  base.ratio = renderer.getPixelRatio();
  take(main, camera, base);
  take(chosen, plain, params);

  const [r, y] = LOOKS[lookNow].at;                      // 拡大する点は、灯台の右の縁に置く
  point.set(Math.cos(view.theta) * r, y, -Math.sin(view.theta) * r).project(plain);
  part.at.value.set(point.x * 0.5 + 0.5, point.y * 0.5 + 0.5);
  part.span.value.set(SPAN / innerWidth, SPAN / innerHeight);
  aimed.style.left = part.at.value.x * innerWidth - SPAN / 2 + 'px';
  aimed.style.bottom = part.at.value.y * innerHeight - SPAN / 2 + 'px';
  paste(main, base, 0, GAP);
  paste(chosen, params, innerWidth / 2, innerWidth - SIZE - GAP);
  const names = ['基準の設定', '選んだ設定'];
  [main, chosen].forEach(({ sum }, i) => {
    cards[i].textContent = `${names[i]}\n${sum.width}×${sum.height}画素`;
  });
};

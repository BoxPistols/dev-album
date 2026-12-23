// ---- 重ね描き：照明の位置を少しずつずらして何枚も描き、平均する ----
// 面のある照明の柔らかい影・物の足もとの暗がり・なめらかな輪郭が、同じ仕組みでまとめて得られる
const gl = renderer.getContext(), gpu = gl.getExtension('WEBGL_debug_renderer_info');
const gpuName = gpu ? gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL) : '';
const SLOW = matchMedia('(pointer: coarse)').matches || /SwiftShader|llvmpipe/.test(gpuName);
let LAYERS = SLOW ? 2 : 4;              // 1枚の絵を作るたびに重ねる数。遅い端末では、動かしながら減らす
const STILL = SLOW ? 48 : 160;          // 止まっている間に重ねる上限。ここまで重なったら、描くのを休む

const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
function sheet(uniforms, fragmentShader, more) {         // 画面いっぱいの四角に1回描く計算
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, fragmentShader, depthTest: false, depthWrite: false, ...more,
    vertexShader: `varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  }));
  return new THREE.Scene().add(board);
}
// 1枚ずつ足す。太陽の映り込みのような強すぎる光は、上限で止める
const one = { map: { value: null } };
const addUp = sheet(one, `uniform sampler2D map; varying vec2 vUv;
  void main() { gl_FragColor = vec4(min(texture2D(map, vUv).rgb, 60.0), 1.0); }`, {
  transparent: true, toneMapped: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
});
// 枚数で割って平均し、画面の色に変える
const all = { map: { value: null }, count: { value: 1 } };
const develop = sheet(all, `uniform sampler2D map; uniform float count; varying vec2 vUv;
  void main() {
    vec3 soft = vec3(0.0);                               // にじみ：大きさの違うぼけを足し合わせる
    for (int k = 2; k < 8; k++) for (int i = 0; i < 6; i++) {
      float a = float(i) * 2.39996 + float(k), r = sqrt((float(i) + 0.5) / 6.0) * exp2(float(k));
      vec2 at = vUv + vec2(cos(a), sin(a)) * r / vec2(textureSize(map, 0));
      soft += textureLod(map, at, float(k)).rgb / 36.0;
    }
    vec3 light = mix(texture2D(map, vUv).rgb, soft, 0.07) / count;
    vec2 p = vUv - 0.5;
    gl_FragColor = vec4(light * (1.0 - 0.5 * dot(p, p)), 1.0);   // 周りを少しだけ暗くする
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float grain = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))));
    gl_FragColor.rgb += (grain - 0.5) / 255.0;           // 階調の段を目立たせない
  }`);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.8;

// n番目の点が、それまでの点のすき間に入る列（0〜1）。乱数より早く、むらが消える
const STEPS = [0.7548776662, 0.5698402910, 0.8191725134, 0.6710436067, 0.5497004779, 0.2360679775];
const spread = (n, k) => (0.5 + (n + 1) * STEPS[k]) % 1;
for (const lamp of LAMPS) lamp.size = Math.sqrt(lamp.w * lamp.h) / lamp.panel.position.length();
dome.size = 1.6;                                         // 照明の大きさ ÷ 距離
const spot = new THREE.Vector3();
const onLayer = [];                     // 1枚描くたびに呼ぶ処理。ほかの照明やレンズをずらすときに足す
function aim(n, eye) {
  for (const { panel, light, w, h } of LAMPS) {          // 照明の面の中で、光の出る点をずらす
    spot.set((spread(n, 0) - 0.5) * w, (spread(n, 1) - 0.5) * h, 0);
    light.position.copy(panel.localToWorld(spot));
  }
  const up = spread(n, 2), turn = spread(n, 3) * Math.PI * 2, side = Math.sqrt(1 - up * up);
  dome.light.position.set(side * Math.cos(turn), up, side * Math.sin(turn)).multiplyScalar(12);
  // 1枚ごとの影も、照明を枚数で分けた大きさの分だけぼかす。少ない枚数でも、影の段が見えなくなる
  for (const { light, size } of [...LAMPS, dome]) {
    light.shadow.radius = Math.round(1200 * size / Math.sqrt(LAYERS)) + spread(n, 1) * 0.99;
  }
  for (const f of onLayer) f(n, eye);
}

// フィルム：1つの視点の、重ねている途中の画像
function makeFilm() {
  const more = { type: THREE.HalfFloatType };            // 1を超える明るさも残せる、半精度の小数
  return {
    layer: new THREE.WebGLRenderTarget(1, 1, { ...more, samples: SLOW ? 4 : 0 }),
    sum: new THREE.WebGLRenderTarget(1, 1, {
      ...more, depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter,
    }),
    count: 0, seen: new THREE.Matrix4(),
  };
}
let moving = true;                                       // 物が動かないデモは、falseにする
const films = [];
redraw = () => { for (const f of films) f.count = 0; };  // 値を変えたら呼ぶ。最初から重ね直す
function shoot(film, eye, w, h) {
  if (w !== film.sum.width || h !== film.sum.height) {
    film.layer.setSize(w, h);
    film.sum.setSize(w, h);
    film.count = 0;
  }
  if (moving || !film.seen.equals(eye.matrixWorld)) film.count = 0;
  film.seen.copy(eye.matrixWorld);
  const end = Math.min(STILL, film.count + LAYERS), drawn = film.count < end;   // drawnは、重ね終わるとfalse
  for (; film.count < end; film.count++) {
    aim(film.count, eye);
    // 1画素の中でも、見る位置をずらす。平均すると、輪郭がなめらかになる
    eye.setViewOffset(w, h, spread(film.count, 4) - 0.5, spread(film.count, 5) - 0.5, w, h);
    renderer.setRenderTarget(film.layer);
    renderer.render(scene, eye);
    film.sum.texture.generateMipmaps = film.count === end - 1;   // にじみに使う縮小画像は、最後の1回だけ作る
    renderer.setRenderTarget(film.sum);
    renderer.autoClear = film.count === 0;               // 2枚目からは、消さずに足していく
    one.map.value = film.layer.texture;
    renderer.render(addUp, flat);
    renderer.autoClear = true;
  }
  eye.clearViewOffset();
  renderer.setRenderTarget(null);
  return drawn;
}
function show(film) {
  all.map.value = film.sum.texture;
  all.count.value = film.count;
  renderer.render(develop, flat);
}
// 描くのに時間がかかる端末では、重ねる数、続いて解像度を1段ずつ下げる。
// 2段下げても速くならないとき（電池を節約する設定で、1秒の枚数が抑えられているときなど）は、元に戻す
const LEVELS = [...Array.from({ length: LAYERS }, (_, i) => [LAYERS - i, 1]), [1, 0.8], [1, 0.64]];
const pace = { level: 0, from: 0, was: 0, sum: 0, frames: 0, last: 0, settled: false };
const sharp = renderer.getPixelRatio();
function setLevel(level) {
  pace.level = level;
  LAYERS = LEVELS[level][0];
  renderer.setPixelRatio(sharp * LEVELS[level][1]);
}
onFrame.push(() => {
  const now = performance.now(), ms = now - pace.last;
  pace.last = now;
  if (pace.settled || ms > 250) return;                  // 休んでいた後の1枚は、数えない
  pace.sum += ms;
  if (++pace.frames < 30) return;
  const average = pace.sum / pace.frames;                // 30枚の平均で決める
  pace.sum = pace.frames = 0;
  if (average < 24) return;
  const tried = pace.level - pace.from >= 2;
  if (tried && average > pace.was * 0.92) { setLevel(pace.from); pace.settled = true; return; }
  if (tried || !pace.was) { pace.from = pace.level; pace.was = average; }
  if (pace.level + 1 < LEVELS.length) setLevel(pace.level + 1);
  else pace.settled = true;
});
const main = makeFilm(), pixels = new THREE.Vector2();
films.push(main);
window.addEventListener('resize', () => redraw());      // 大きさを入れ直すと画面は消えるので、最初から重ね直す
draw = () => {
  camera.updateMatrixWorld();
  renderer.getDrawingBufferSize(pixels);
  const drawn = shoot(main, camera, pixels.x, pixels.y);
  if (drawn) show(main);                                 // 重ね終わったら、画面はそのまま残す
  return drawn;
};

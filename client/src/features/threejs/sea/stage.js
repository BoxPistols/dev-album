// ---- 土台：1を超える明るさのまま描き（HDR）、にじみ・自動露出・画面の色への変換をまとめて行う ----
const renderer = new THREE.WebGLRenderer({ powerPreference: 'high-performance' });
if (!renderer.capabilities.isWebGL2) throw new Error('この描画には、WebGL 2に対応したブラウザが必要です。');
if (!['EXT_color_buffer_float', 'EXT_color_buffer_half_float'].some((name) => renderer.getContext().getExtension(name))) {
  throw new Error('この描画には、半精度の小数の画像に描けるGPUが必要です。別の端末かブラウザで開いてください。');
}
renderer.autoClear = false;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.3, 30000);
const onFrame = [];    // 毎フレーム、描く前に呼ぶ処理
const onScene = [];    // 場面を描いた直後、後処理の前に呼ぶ処理（描いた絵に光を足すときに使う）
const onScreen = [];   // 画面に描いた後に呼ぶ処理

// GPUが使えない環境（CPUで描く代わりの仕組み）やスマートフォンでは、計算の量を減らす
const gpuInfo = renderer.getContext().getExtension('WEBGL_debug_renderer_info');
const gpuName = gpuInfo ? renderer.getContext().getParameter(gpuInfo.UNMASKED_RENDERER_WEBGL) : '';
const LIGHT = /SwiftShader|llvmpipe|Basic Render/i.test(gpuName) || window.matchMedia('(pointer: coarse)').matches;

// 画面いっぱいの板に1回描く。空・波・後処理は、すべてこの「描いて画像に残す」計算で作る
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
quad.frustumCulled = false;
const quadScene = new THREE.Scene();
quadScene.add(quad);
const quadCamera = new THREE.Camera();
function makePass(fragmentShader, uniforms = {}, options = {}) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms,
    vertexShader: 'out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'precision highp sampler2D; precision highp sampler3D;' + fragmentShader,
    ...options,
  });
}
function drawPass(material, target, layer = 0) {
  quad.material = material;
  renderer.setRenderTarget(target, layer);
  renderer.render(quadScene, quadCamera);
}
const hdrTarget = (w, h, options = {}) => new THREE.WebGLRenderTarget(w, h, {
  type: THREE.HalfFloatType, depthBuffer: false, ...options,   // 半精度の小数。1を超える明るさも入る
});
// 新しい絵を、前の絵に少しずつ混ぜる設定（blendAlphaが混ぜる割合）
const BLEND_IN = {
  transparent: true, blending: THREE.CustomBlending, blendAlpha: 1,
  blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor,
  blendSrcAlpha: THREE.ConstantAlphaFactor, blendDstAlpha: THREE.OneMinusConstantAlphaFactor,
};

// 下描き：1を超える明るさも残せる画像。1画素を4点で調べて、輪郭のギザギザを消す（MSAA）
const hdr = hdrTarget(1, 1, { depthBuffer: true, samples: 4 });

// ---- にじみ（ブルーム）：半分ずつ縮めながらぼかし、広げながら混ぜ戻す ----
const BLOOM_LEVELS = 6;
const bloomDown = Array.from({ length: BLOOM_LEVELS }, () => hdrTarget(1, 1));
const bloomUp = Array.from({ length: BLOOM_LEVELS - 1 }, () => hdrTarget(1, 1));
const downPass = makePass(`
  uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uFirst;
  in vec2 vUv; out vec4 o;
  vec3 s(float x, float y) { return min(texture(tSrc, vUv + vec2(x, y) * uTexel).rgb, 4000.0); }
  // 4点を平均するときに、飛び抜けて明るい点の重みを下げる。1画素だけのきらめきで、にじみが点滅するのを防ぐ
  float weight(vec3 c) { return mix(1.0, 1.0 / (1.0 + max(c.r, max(c.g, c.b))), uFirst); }
  vec3 four(vec3 p, vec3 q, vec3 r, vec3 t) {
    vec4 w = vec4(weight(p), weight(q), weight(r), weight(t));
    return (p * w.x + q * w.y + r * w.z + t * w.w) / dot(w, vec4(1.0));
  }
  void main() {
    vec3 a = s(-2.0, 2.0), b = s(0.0, 2.0), c = s(2.0, 2.0), d = s(-2.0, 0.0), e = s(0.0, 0.0), f = s(2.0, 0.0);
    vec3 g = s(-2.0, -2.0), h = s(0.0, -2.0), i = s(2.0, -2.0);
    vec3 j = s(-1.0, 1.0), k = s(1.0, 1.0), l = s(-1.0, -1.0), m = s(1.0, -1.0);
    vec3 around = four(a, b, d, e) + four(b, c, e, f) + four(d, e, g, h) + four(e, f, h, i);
    o = vec4(four(j, k, l, m) * 0.5 + around * 0.125, 1.0);   // 中央の4点を半分、周りの4組を残りの半分
  }`, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uFirst: { value: 0 } });
const upPass = makePass(`
  uniform sampler2D tSrc, tBase; uniform vec2 uTexel;
  in vec2 vUv; out vec4 o;
  vec3 s(float x, float y) { return texture(tSrc, vUv + vec2(x, y) * uTexel).rgb; }
  void main() {
    vec3 c = s(0.0, 0.0) * 4.0 + (s(1.0, 0.0) + s(-1.0, 0.0) + s(0.0, 1.0) + s(0.0, -1.0)) * 2.0;
    c += s(1.0, 1.0) + s(-1.0, 1.0) + s(1.0, -1.0) + s(-1.0, -1.0);
    o = vec4(mix(texture(tBase, vUv).rgb, c / 16.0, 0.62), 1.0);
  }`, { tSrc: { value: null }, tBase: { value: null }, uTexel: { value: new THREE.Vector2() } });

// ---- 自動露出：画面の平均の明るさから倍率を決め、目が慣れるように少しずつ近づける ----
const adapted = hdrTarget(1, 1);
const adaptPass = makePass(`
  uniform sampler2D tSmall; uniform float uAuto; out vec4 o;
  void main() {
    float sum = 0.0, total = 0.0;
    for (int i = 0; i < 64; i++) {
      vec2 p = (vec2(i % 8, i / 8) + 0.5) / 8.0; float w = 1.0 - 0.7 * length(p - 0.5);   // 画面の中央を重く見る
      sum += w * log2(max(dot(textureLod(tSmall, p, 0.0).rgb, vec3(0.2126, 0.7152, 0.0722)), 1e-4));
      total += w;
    }
    o = vec4(mix(1.0, pow(0.36 / exp2(sum / total), 0.8), uAuto));
  }`, { tSmall: { value: null }, uAuto: { value: 1 } }, BLEND_IN);

// ---- 仕上げ：にじみを混ぜ、明るさを画面の範囲に収め（AgX）、sRGBに直し、階調の段を散らす ----
const finalPass = makePass(`
  uniform sampler2D tHdr, tBloom, tAdapted; uniform float uBloom, uExposure, uVignette, uContrast, uSaturation, uTone;
  in vec2 vUv; out vec4 o;
  // AgX：明るい所ほど色が白へ抜ける、フィルムに近い変換
  vec3 agx(vec3 c) {
    const mat3 IN = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051,
      0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104);
    const mat3 OUT = mat3(1.19687900512017, -0.0528968517574562, -0.0529716355144438,
      -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116);
    c = clamp((log2(max(IN * c, 1e-10)) + 12.47393) / 16.5, 0.0, 1.0);
    vec3 x2 = c * c, x4 = x2 * x2;
    c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + 0.4298 * x2 + 0.1191 * c - 0.00232;
    c = pow(max(c, 0.0), vec3(uContrast));                                    // 締まり
    c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, uSaturation);      // 鮮やかさ
    return pow(max(OUT * c, 0.0), vec3(2.2));
  }
  vec3 toSrgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
  void main() {
    vec3 c = mix(texture(tHdr, vUv).rgb, texture(tBloom, vUv).rgb, uBloom);
    vec2 q = vUv - 0.5;
    c *= uExposure * texture(tAdapted, vec2(0.5)).r * (1.0 - uVignette * dot(q, q) * 1.6);   // 露出と、周辺の減光
    c = toSrgb(clamp(mix(c, agx(c), uTone), 0.0, 1.0));
    float dither = fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)));
    dither = fract(52.9829189 * dither) - 0.5;                               // 画素ごとに違う、-0.5から0.5までの値
    o = vec4(c + dither / 255.0, 1.0);
  }`, {
  tHdr: { value: hdr.texture }, tBloom: { value: null }, tAdapted: { value: adapted.texture },
  uBloom: { value: 0.05 }, uExposure: { value: 1 }, uVignette: { value: 0.5 }, uTone: { value: 1 },
  uContrast: { value: 1.18 }, uSaturation: { value: 1.2 },   // この場面に合わせた調整。AgXの標準は、どちらも1
});

// ---- 画面の大きさと、重いときの解像度の自動調整 ----
let quality = LIGHT ? 0.6 : 1;
let idle = 0;        // 止めてから絵が落ち着くまでの進み具合。1になったら、描くのをやめる
let stale = false;   // 次に描く前に、画像の大きさを作り直すか
function resize() {
  idle = 0;
  const w = window.innerWidth, h = window.innerHeight, ratio = Math.min(2, window.devicePixelRatio) * quality;
  renderer.setPixelRatio(ratio);
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const W = Math.max(8, Math.round(w * ratio)), H = Math.max(8, Math.round(h * ratio));
  hdr.setSize(W, H);
  for (let i = 0; i < BLOOM_LEVELS; i++) {
    const x = Math.max(1, W >> (i + 1)), y = Math.max(1, H >> (i + 1));
    bloomDown[i].setSize(x, y);
    if (i < BLOOM_LEVELS - 1) bloomUp[i].setSize(x, y);
  }
}
// 枠の大きさが変わったら、速さを比べ直す
window.addEventListener('resize', () => {
  Object.assign(pace, { sum: 0, count: 0, before: 0, done: false });
  resize();
});
resize();
// 45フレームか3秒の平均が1秒に42回を下回ったら、描く画素を減らす。
// 減らしても速くならないなら、原因は画素の数ではない（省電力で30回に抑えられているなど）。
// そのときは元に戻して、調整をやめる
const pace = { sum: 0, count: 0, before: 0, done: false, slow: false };
function keepSmooth(dt) {
  // 1回だけ長く空いたのは、タブを隠していた間。続けて長いなら、描くのに時間がかかっている
  const slow = dt > 0.25, hidden = slow && !pace.slow;
  pace.slow = slow;
  if (pace.done || hidden) return;
  pace.sum += dt;
  if (++pace.count < 45 && pace.sum < 3) return;
  const mean = pace.sum / pace.count;
  pace.sum = pace.count = 0;
  if (pace.before && mean > pace.before * 0.92) { quality /= 0.8; pace.done = true; }
  else if (mean > 1 / 42 && quality > 0.5) { pace.before = mean; quality *= 0.8; }
  else { pace.before = 0; return; }
  stale = true;   // 描いた後に大きさを変えると、その1枚が消えて黒くなる。印だけ付けて、次に描く直前に変える
}

let drawn = 0;
function drawToScreen(dt) {
  renderer.setRenderTarget(hdr);
  renderer.clear();
  renderer.render(scene, camera);
  for (const f of onScene) f();
  let src = hdr;
  for (let i = 0; i < BLOOM_LEVELS; i++) {
    downPass.uniforms.tSrc.value = src.texture;
    downPass.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
    downPass.uniforms.uFirst.value = i === 0 ? 1 : 0;
    drawPass(downPass, bloomDown[i]);
    src = bloomDown[i];
  }
  adaptPass.uniforms.tSmall.value = src.texture;
  adaptPass.blendAlpha = drawn++ < 2 ? 1 : 1 - Math.exp(-dt * 1.6);
  drawPass(adaptPass, adapted);
  for (let i = BLOOM_LEVELS - 2; i >= 0; i--) {
    upPass.uniforms.tSrc.value = src.texture;
    upPass.uniforms.tBase.value = bloomDown[i].texture;
    upPass.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
    drawPass(upPass, bloomUp[i]);
    src = bloomUp[i];
  }
  finalPass.uniforms.tBloom.value = src.texture;
  drawPass(finalPass, null);
  for (const f of onScreen) f();
}

// ---- カメラ：ドラッグか矢印キーで回り込み、2本の指・クリックした後のホイール・＋－キーで近づく（view.lockedをtrueにすると操作を受けず、view.wheelをfalseにするとホイールだけ受けない） ----
let paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;   // OSで動きを減らす設定なら、止めた状態から始める
const view = { target: new THREE.Vector3(0, 4, 0), r: 30, theta: 2.4, phi: 1.46, minR: 9, maxR: 90, minPhi: 0.3, maxPhi: 1.53, drift: 0.01 };
const eased = { r: 30, theta: 2.4, phi: 1.46 };
function placeCamera(dt) {
  if (!paused && !view.touched) view.theta += view.drift * dt;     // 触るまでは、ゆっくり回り込む
  const k = 1 - Math.exp(-dt * 9);
  for (const key of ['r', 'theta', 'phi']) eased[key] += (view[key] - eased[key]) * k;
  const s = Math.sin(eased.phi) * eased.r;
  const y = Math.max(view.floor || 0, view.target.y + eased.r * Math.cos(eased.phi));
  camera.position.set(view.target.x + s * Math.sin(eased.theta), y, view.target.z + s * Math.cos(eased.theta));
  camera.lookAt(view.target);
  camera.updateMatrixWorld();
}
function setView(values) { Object.assign(view, values); ['r', 'theta', 'phi'].forEach((key) => { eased[key] = view[key]; }); }
function turn(dTheta, dPhi) {
  view.theta += dTheta; view.phi = Math.min(view.maxPhi, Math.max(view.minPhi, view.phi + dPhi)); view.touched = true; idle = 0;
}
function zoom(rate) { view.r = Math.min(view.maxR, Math.max(view.minR, view.r * rate)); view.touched = true; idle = 0; }
const canvas = renderer.domElement;
canvas.style.touchAction = 'pan-y'; canvas.tabIndex = 0; canvas.setAttribute('role', 'img');
canvas.setAttribute('aria-label', '3Dの海と空。矢印キーで視点を回し、プラスとマイナスのキーで近づく・離れる');
// GPUの都合で描画が止まり、戻ってきたとき。始めに1回だけ計算した空や波の画像も消えているので、最初から読み込み直す
canvas.addEventListener('webglcontextrestored', () => window.location.reload());
const held = new Map();   // 触れている指（マウスなら押している間）の位置
let wheelOn = false;
const between = () => { const [a, b] = [...held.values()]; return Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])); };
canvas.addEventListener('pointerdown', (e) => { if (view.locked) return; held.set(e.pointerId, [e.clientX, e.clientY]); wheelOn = true; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  if (!e.buttons) held.delete(e.pointerId);   // 離した合図は、右クリックのメニューが開くと届かないことがある
  const from = held.get(e.pointerId);
  if (!from) return;
  const before = held.size === 2 ? between() : 0;
  held.set(e.pointerId, [e.clientX, e.clientY]);
  if (before) zoom(before / between()); else turn((from[0] - e.clientX) * 0.005, (from[1] - e.clientY) * 0.004);
});
['pointerup', 'pointercancel'].forEach((type) => canvas.addEventListener(type, (e) => { held.delete(e.pointerId); }));
canvas.addEventListener('pointerleave', () => { if (!held.size) wheelOn = false; });
canvas.addEventListener('wheel', (e) => {
  if (!wheelOn || view.locked || view.wheel === false || view.minR === view.maxR) return;   // 1回押すまでと、近づけない場面では、ページの移動に使う
  if (e.ctrlKey || e.metaKey) return;                               // ページの拡大縮小は、そのまま通す
  e.preventDefault();
  zoom(1 + e.deltaY * 0.001);
}, { passive: false });
canvas.addEventListener('keydown', (e) => {
  if (view.locked || e.ctrlKey || e.metaKey || e.altKey) return;    // ブラウザの拡大縮小や「戻る」のキーは、そのまま通す
  const move = { ArrowLeft: [-0.08, 0], ArrowRight: [0.08, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[e.key];
  if (move) turn(...move); else if (e.key === '+' || e.key === ';') zoom(0.9); else if (e.key === '-') zoom(1.1); else return;
  e.preventDefault();
});

// ---- ページの操作パネルから届く値を受け取る。自分のプロジェクトでは、手元の操作パネルにつなぐ ----
function listen(params, apply) {
  let changed = true;
  window.addEventListener('message', (e) => {
    if (e.source !== window.parent || !e.data) return;
    idle = 0;
    if (e.data.type === 'demo-pause') paused = e.data.paused;
    if (e.data.type !== 'demo-params' || Object.entries(e.data.values).every(([key, value]) => params[key] === value)) return;
    Object.assign(params, e.data.values);
    changed = true;
  });
  onFrame.push(() => { if (changed) { changed = false; apply(params); } });   // 何度届いても、反映は1フレームに1回
  window.parent.postMessage({ type: 'demo-ready' }, '*');
}

// ---- 毎フレームの処理。画面の外にある間と、止めた絵が落ち着いた後は描かない ----
let visible = true, last = null, time = 20;   // 始まりの時刻を決めておくと、開くたびに同じ海から始まる
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; }).observe(canvas);
renderer.setAnimationLoop((ms) => {
  if (!visible || idle >= 1) { last = null; return; }
  const real = last === null ? 1 / 60 : ms / 1000 - last, dt = paused ? 0 : Math.min(real, 0.1);
  last = ms / 1000;
  idle = paused ? idle + Math.min(1 / 24, real / 1.5) : 0;     // 止めた後も、24枚と1.5秒のどちらも過ぎるまでは描く
  if (stale) { stale = false; resize(); }
  time += dt;
  for (const f of onFrame) f(time, dt, Math.min(real, 0.1));   // 海の時刻、海の経過時間、実際の経過時間（止めている間も、視点は動かせる）
  drawToScreen(Math.min(real, 0.1));
  keepSmooth(real);
});

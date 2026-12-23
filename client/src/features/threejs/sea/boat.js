// ---- 船：式で形を作り、波の高さに合わせて浮かべる。船首は+x、単位はm ----
const boat = new THREE.Group(), LENGTH = 11, BEAM = 1.72;   // 船の長さと、幅の半分
scene.add(boat);
const lerp = THREE.MathUtils.lerp, clamp01 = (x) => THREE.MathUtils.clamp(x, 0, 1), V = (x, y, z) => new THREE.Vector3(x, y, z);

// 2つの数(u, v)から点を返す関数を、なめらかな面にする。船体・甲板・帆は、全部これで作る
function surface(nu, nv, point) {
  const pos = [], uv = [], index = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const p = point(i / nu, j / nv);
    pos.push(p[0], p[1], p[2]); uv.push(p[3] ?? i / nu, p[4] ?? j / nv);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + nu + 1;
    index.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
function add(geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  boat.add(m);
  return m;
}
// 2点を結ぶ棒・綱
function rod(a, b, radius, material) {
  const d = b.clone().sub(a), m = add(new THREE.CylinderGeometry(radius, radius, d.length(), 8), material);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return m;
}
const tube = (points, radius, material) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 80, radius, 8), material);

// ---- 素材：塗り分け・木目・帆布は、その場で描いた画像を貼る ----
function canvasTexture(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const paint = canvasTexture(4, 512, (g, w, h) => {              // 船体の塗り分け。縦が高さ（下から船底・白・紺の帯・白・紺の帯・白）
  [['#f3f1ea', 0, 1], ['#7c2a22', 0, 0.40], ['#1b2f49', 0.43, 0.475], ['#1b2f49', 0.80, 0.825]].forEach(([color, a, b]) => {
    g.fillStyle = color; g.fillRect(0, h * (1 - b), w, h * (b - a));
  });
});
const teak = canvasTexture(256, 256, (g, w, h) => {             // 甲板の板。目地は黒い線
  g.fillStyle = '#a9835a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = i % 2 ? 'rgba(70,44,22,0.10)' : 'rgba(214,178,132,0.10)';
    g.fillRect(Math.random() * w, Math.random() * h, 30 + Math.random() * 90, 1);
  }
  g.fillStyle = '#2a221c';
  for (let y = 0; y < 4; y++) g.fillRect(0, y * 64, w, 4);
}, [2.2, 4.4]);
const cloth = canvasTexture(512, 1024, (g, w, h) => {           // 帆布。継ぎ目と、角の当て布
  g.fillStyle = '#f4f0e6'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(120,110,95,0.55)'; g.lineWidth = 2;
  for (let y = 40; y < h; y += 84) for (const shift of [0, 7]) { g.beginPath(); g.moveTo(0, y + shift); g.lineTo(w, y + shift + 26); g.stroke(); }
  g.fillStyle = 'rgba(160,150,132,0.25)';
  [[0, h, 130], [w, h, 110], [0, 0, 90]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
});
const glossy = (values) => new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide, ...values });
const hullPaint = glossy({ map: paint }), white = glossy({ color: 0xece9e0, clearcoat: 0.6 }), varnish = glossy({ color: 0x6b3d1e, roughness: 0.4 });
const glass = glossy({ color: 0x05080b, roughness: 0.04 }), wood = new THREE.MeshStandardMaterial({ map: teak, roughness: 0.72 });
const steel = new THREE.MeshStandardMaterial({ color: 0xc9ced2, roughness: 0.22, metalness: 1 });
const rope = new THREE.MeshStandardMaterial({ color: 0x8d8f92, roughness: 0.5, metalness: 0.6 }), dark = new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.7 });
// 帆は薄い布なので、裏から日が当たると透けて光る。標準の陰影の計算に、裏側からの光を足す
const sail = new THREE.MeshStandardMaterial({ map: cloth, roughness: 0.8, side: THREE.DoubleSide });
sail.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.0, 0.93, 0.8) * directLight.color * saturate(-dot(geometryNormal, directLight.direction)) * 0.16;`);
};

// ---- 船体：船尾(u=0)から船首(u=1)まで、輪切りの形を少しずつ変えながらつなぐ ----
const smooth = THREE.MathUtils.smoothstep;
function station(u) {
  const t = clamp01((u - 0.42) / 0.58);
  return {
    x: (u - 0.5) * LENGTH, bow: t,
    half: BEAM * (1 - t ** 2.35) * lerp(0.72, 1, smooth(u, -0.1, 0.45)) + 0.02,        // 幅の半分
    top: 0.92 + 1.05 * Math.max(0, u - 0.3) ** 2 + 0.12 * (1 - u) ** 2,                 // 船べりの高さ（船首が高い）
    keel: -0.68 * Math.sin(Math.PI * lerp(0.16, 0.985, u)) ** 0.62,                     // 船底の深さ
  };
}
function section(s, v) {                                        // 輪切り1枚の、右の船べり(v=0)から左の船べり(v=1)までの点
  const a = v * Math.PI, y = lerp(s.top, s.keel, Math.sin(a) ** 0.78), drop = (s.top - y) / (s.top - s.keel);
  return { y, drop, z: s.half * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.62 * (1 - 0.06 * drop), paint: (y + 0.9) / 2.4 };
}
const sternX = (u, drop) => 0.33 * (1 - smooth(u, 0, 0.06)) * drop;
add(surface(96, 48, (u, v) => { const s = station(u), p = section(s, v); return [s.x - 1.35 * s.bow ** 3 * p.drop - sternX(u, p.drop), p.y, p.z, u, p.paint]; }), hullPaint);
add(surface(1, 24, (u, v) => { const s = station(0), p = section(s, v); return [s.x - sternX(0, p.drop), p.y, p.z * (1 - u), 0, p.paint]; }), hullPaint);
add(surface(72, 12, (u, v) => {                                  // 甲板。中央が少し高い
  const s = station(u * 0.985), w = v * 2 - 1;
  return [s.x, s.top - 0.03 + 0.07 * (1 - w * w), w * s.half * 0.97, s.x * 0.4, w * s.half * 0.5];
}), wood);
for (const side of [-1, 1]) {
  const along = (f, h, a, b) => Array.from({ length: 40 }, (_, i) => { const s = station(lerp(a, b, i / 39)); return V(s.x, s.top + h, side * s.half * f); });
  tube(along(1, 0.03, 0, 0.99), 0.045, varnish);                 // 船べり
  tube(along(0.95, 0.62, 0.03, 0.9), 0.011, rope);               // 命綱
  tube(along(0.95, 0.34, 0.03, 0.9), 0.009, rope);
  along(0.95, 0, 0.03, 0.9).filter((_, i) => i % 6 === 0).forEach((p) => rod(p, p.clone().setY(p.y + 0.64), 0.014, steel));
}
{                                                                // 船首と船尾の手すり
  const f = station(0.9), n = station(0.995), b = station(0.03);
  for (const h of [0.34, 0.64]) {
    tube([V(f.x, f.top + h, -f.half * 0.95), V(n.x + 0.1, n.top + h, -0.12), V(n.x + 0.1, n.top + h, 0.12), V(f.x, f.top + h, f.half * 0.95)], 0.018, steel);
    tube([V(b.x + 0.7, b.top + h, -b.half * 0.95), V(b.x - 0.05, b.top + h, -b.half * 0.86), V(b.x - 0.05, b.top + h, b.half * 0.86), V(b.x + 0.7, b.top + h, b.half * 0.95)], 0.018, steel);
  }
}

// ---- 船室・操舵席：横から見た形を押し出し、前へ行くほど細くする ----
function cabin(points, width, bevel, material) {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  points.slice(1).forEach((q) => (q.length === 2 ? shape.lineTo(...q) : shape.quadraticCurveTo(...q)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: width * 2 - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 20 });
  g.translate(0, 0, bevel - width);
  const q = g.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const x = q.getX(i), t = clamp01((x + 1.4) / 4.4);
    q.setXYZ(i, x, q.getY(i) + station(clamp01(x / LENGTH + 0.5)).top, q.getZ(i) * lerp(1, 0.5, t ** 1.6));
  }
  g.computeVertexNormals();
  return add(g, material);
}
cabin([[-1.4, -0.1], [-1.32, 0.52], [1.0, 0.44], [2.1, 0.40, 2.95, -0.1]], 1.02, 0.1, white);
for (const [a, b] of [[-1.0, 0.1], [0.32, 1.3]]) cabin([[a, 0.17], [a + 0.05, 0.36], [b - 0.04, 0.345], [b, 0.17]], 1.13, 0.01, glass);   // 横の窓
cabin([[1.55, 0.38], [1.55, 0.46], [2.05, 0.40], [2.05, 0.30]], 0.34, 0.02, glass);        // 天窓
cabin([[-1.36, 0.62], [-1.36, 0.68], [-0.35, 0.65], [-0.35, 0.59]], 0.36, 0.02, varnish);  // 出入り口のふた
function box(w, h, d) {
  const r = Math.min(0.04, h * 0.4), g = new THREE.ExtrudeGeometry(new THREE.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => new THREE.Vector2(x * (w / 2 - r), y * (d / 2 - r)))), { depth: h - r * 2, bevelSize: r, bevelThickness: r, bevelSegments: 4 });
  return g.rotateX(-Math.PI / 2).translate(0, r, 0);
}
for (const z of [-0.98, 0.98]) { add(box(2.7, 0.36, 0.42), white, -2.95, 0.98, z); add(box(2.5, 0.05, 0.36), wood, -2.95, 1.34, z); }   // 腰掛け
add(box(2.6, 0.03, 1.4), dark, -2.95, 1.0, 0);
add(new THREE.CylinderGeometry(0.07, 0.11, 0.85, 16), white, -3.6, 1.4, 0);
const wheel = add(new THREE.TorusGeometry(0.42, 0.022, 10, 48), steel, -3.48, 1.75, 0);    // 舵輪
wheel.rotation.y = Math.PI / 2;
for (let i = 0; i < 3; i++) { const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.84, 6), steel); spoke.rotation.z = i * Math.PI / 3; wheel.add(spoke); }

// ---- 帆柱・綱・帆 ----
const MAST = 0.85, HEAD = 14.2, boomEnd = V(-3.35, 2.42, 0.95);  // 帆柱の位置と高さ、帆桁の先（風を受けて+zへ開く）
add(new THREE.CylinderGeometry(0.055, 0.09, HEAD - 1.2, 16), white, MAST, (HEAD + 1.2) / 2, 0);
rod(V(MAST - 0.05, 2.35, 0), boomEnd, 0.05, white);
rod(V(MAST, 9.2, -0.62), V(MAST, 9.2, 0.62), 0.022, white);
rod(V(MAST, 5.4, -0.8), V(MAST, 5.4, 0.8), 0.022, white);
for (const z of [-1, 1]) [[HEAD - 0.6, 0], [9.2, 0.62], [5.4, 0.8], [1.1, 1.55]].forEach(([y, w], i, all) => { if (i) rod(V(MAST, all[i - 1][0], all[i - 1][1] * z), V(MAST, y, w * z), 0.011, rope); });
rod(V(MAST, HEAD - 0.1, 0), V(-5.45, 1.05, 0), 0.011, rope);
rod(V(MAST + 0.05, HEAD - 0.5, 0), V(5.3, 1.5, 0), 0.013, rope);
rod(boomEnd.clone().lerp(V(MAST, 2.35, 0), 0.2), V(-3.0, 1.35, 0.1), 0.012, rope);
// 前の縁から後ろの縁へ、風でふくらんだ弧を張る。上へ行くほど外へ逃げる（ねじれ）
function sailSurface({ tack, head, clew, roach, depth, twist }) {
  return surface(28, 48, (c, s) => {
    const front = tack.clone().lerp(head, s), chord = clew.clone().lerp(head, s).sub(front), len = Math.max(chord.length(), 1e-3) + Math.sin(Math.PI * s) * roach;
    chord.normalize();
    const belly = depth * 4 * c * (1 - c) * (1.25 - 0.5 * c) + twist * s * (1 - s * 0.35) * c;
    const p = front.addScaledVector(chord, c * len).addScaledVector(V(-chord.z, 0, chord.x).normalize(), belly * len);
    return [p.x, p.y, p.z, c, s];
  });
}
add(sailSurface({ tack: V(MAST - 0.09, 2.5, 0), head: V(MAST - 0.09, HEAD - 0.5, 0), clew: boomEnd.clone().setY(2.55), roach: 0.75, depth: -0.10, twist: -0.16 }), sail);
add(sailSurface({ tack: V(5.1, 1.75, 0), head: V(1.12, HEAD - 1.2, 0), clew: V(0.35, 2.15, 1.15), roach: -0.25, depth: -0.12, twist: -0.12 }), sail);

// ---- 日差しと影、空からの光 ----
const sunLamp = new THREE.DirectionalLight(0xffffff, SUN_POWER);
sunLamp.castShadow = true;
sunLamp.shadow.mapSize.set(2048, 2048); sunLamp.shadow.bias = -0.0004; sunLamp.shadow.normalBias = 0.03;
Object.assign(sunLamp.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 80 });
scene.add(sunLamp, sunLamp.target);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
// 空の画像を、塗装や金属に映り込む環境に変える（下半分は海の色）
const envImage = LIGHT ? hdrTarget(256, 128) : hdrTarget(512, 256), pmrem = new THREE.PMREMGenerator(renderer);
const envPass = makePass(AIR_GLSL + `
  uniform sampler2D tPano; uniform float uSunPower; in vec2 vUv; out vec4 o;
  void main() {
    float a = (vUv.x - 0.5) * TAU, e = (vUv.y - 0.5) * PI; vec3 d = vec3(cos(a) * cos(e), sin(e), sin(a) * cos(e));
    vec3 up = textureLod(tPano, skyUv(vec3(d.x, abs(d.y), d.z)), 2.0).rgb * uSunPower;
    vec3 sea = textureLod(tPano, vec2(0.5, 0.55), 8.0).rgb * uSunPower * vec3(0.07, 0.17, 0.21);
    o = vec4(d.y > 0.0 ? up : mix(sea, up, 0.02 + 0.98 * pow(1.0 + d.y, 5.0)), 1.0);
  }`, { tPano: { value: pano.texture }, uSunPower: { value: SUN_POWER } });
let environment = null;
function updateEnvironment() {
  drawPass(envPass, envImage);
  environment = pmrem.fromEquirectangular(envImage.texture, environment);   // 2回目からは、同じ画像に描き直す
  scene.environment = environment.texture;
}

// ---- 浮かべる：船の下の波の高さをGPUで求め、できあがったのを確かめてから後のフレームで受け取る（待たない） ----
const PROBES = [[4.2, 0], [-4.2, 0], [0, 1.5], [0, -1.5], [0, 0]];   // 高さを調べる点（船首・船尾・右・左・中央）
const gl = renderer.getContext(), heights = new Float32Array(PROBES.length * 4);
const probeTarget = new THREE.WebGLRenderTarget(PROBES.length, 1, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const probePass = makePass(WAVE_GLSL + `
  uniform vec2 uAt[${PROBES.length}]; out vec4 o;
  void main() {
    vec2 at = uAt[int(gl_FragCoord.x)], p = at;
    for (int i = 0; i < 5; i++) p = at - waveAt(p, 2.5).xz;      // 波で横へずれる分を戻し、ちょうど真下に来る水を探す
    o = vec4(waveAt(p, 2.5).y, 0.0, 0.0, 1.0);
  }`, { ...waveUniforms, uAt: { value: PROBES.map(() => new THREE.Vector2()) } });
let pending = null;
function readHeights(first) {
  if (!FULL_FLOAT) return;                                       // 32ビットの小数で描けない端末では、船を平らに浮かべる
  if (pending) {
    const state = gl.clientWaitSync(pending.fence, 0, 0);
    if (state === gl.TIMEOUT_EXPIRED) return;                    // まだ計算の途中。次のフレームで見に来る
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pending.buffer);
    if (state !== gl.WAIT_FAILED) gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, heights);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.deleteSync(pending.fence); gl.deleteBuffer(pending.buffer);
    pending = null;
  }
  drawPass(probePass, probeTarget);
  if (first) { gl.readPixels(0, 0, PROBES.length, 1, gl.RGBA, gl.FLOAT, heights); return; }   // 最初の1回だけは、待って受け取る
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer);
  gl.bufferData(gl.PIXEL_PACK_BUFFER, heights.byteLength, gl.STREAM_READ);
  gl.readPixels(0, 0, PROBES.length, 1, gl.RGBA, gl.FLOAT, 0);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  pending = { buffer, fence: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) };
  gl.flush();
}
// ばねで引かれるように波の高さへ近づける。重さがあるので、すぐには追いつかない
const motion = { x: 0, z: 0, heading: 0.2, speed: 3.6, y: 0, pitch: 0, roll: 0, vy: 0, vPitch: 0, vRoll: 0, ready: false };
function updateBoat(dt) {
  const m = motion, c = Math.cos(m.heading), s = Math.sin(m.heading), step = Math.min(dt, 0.05);
  m.x += c * m.speed * dt; m.z += s * m.speed * dt;
  PROBES.forEach(([a, b], i) => probePass.uniforms.uAt.value[i].set(m.x + c * a - s * b, m.z + s * a + c * b));
  readHeights(!m.ready);
  const [bow, stern, right, left, mid] = PROBES.map((_, i) => heights[i * 4]);
  const goal = {
    y: (bow + stern + right + left + mid * 2) / 6,
    pitch: Math.atan2(bow - stern, 8.4),        // 船首と船尾は8.4m離れている
    roll: Math.atan2(left - right, 3) * 0.6,   // 正の回転は右側を下げるので、左から右を引く
  };
  if (!m.ready) { Object.assign(m, goal); m.ready = true; }
  m.vy += ((goal.y - m.y) * 14 - m.vy * 5) * step; m.y += m.vy * step;
  m.vPitch += ((goal.pitch - m.pitch) * 11 - m.vPitch * 4) * step; m.pitch += m.vPitch * step;
  m.vRoll += ((goal.roll - m.roll) * 8 - m.vRoll * 3) * step; m.roll += m.vRoll * step;
  boat.position.set(m.x, m.y + 0.12, m.z);
  boat.rotation.set(m.roll + 0.16, -m.heading, m.pitch, 'YZX');   // 0.16は、帆が風を受けていつも傾いている分
  boat.updateMatrixWorld();
  sunLamp.target.position.set(m.x, m.y + 5, m.z);
  sunLamp.position.copy(sunLamp.target.position).addScaledVector(airUniforms.uSun.value, 40);
}

// ---- 水面への映り込み：水面で折り返した位置のカメラから、船だけを先に描いておく ----
const mirror = hdrTarget(1, 1, { depthBuffer: true, samples: 4, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true });
const mirrorCamera = new THREE.PerspectiveCamera(), facing = new THREE.Vector3(), BOAT_LAYER = 1;
mirrorCamera.layers.set(BOAT_LAYER);
boat.traverse((o) => o.layers.enable(BOAT_LAYER)); sunLamp.layers.enable(BOAT_LAYER);
const boatUniforms = {
  tMirror: { value: mirror.texture }, uMirrorView: { value: new THREE.Matrix4() }, tShadow: { value: null }, uShadow: { value: sunLamp.shadow.matrix },
  uBoatInverse: { value: new THREE.Matrix4() }, uBoat: { value: new THREE.Vector4() }, uBoatY: { value: 0 }, uWake: { value: 1 },
};
function drawMirror() {
  const m = motion, eye = camera.position;
  camera.getWorldDirection(facing);
  mirrorCamera.position.set(eye.x, 2 * m.y - eye.y, eye.z);
  mirrorCamera.up.set(0, -1, 0);
  mirrorCamera.lookAt(eye.x + facing.x, 2 * m.y - eye.y - facing.y, eye.z + facing.z);
  mirrorCamera.projectionMatrix.copy(camera.projectionMatrix);
  mirrorCamera.updateMatrixWorld();
  mirror.setSize(Math.max(8, hdr.width >> 1), Math.max(8, hdr.height >> 1));
  renderer.shadowMap.needsUpdate = true;                          // 影はここで1回だけ描き、本番の描画でも使う
  renderer.setRenderTarget(mirror);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(scene, mirrorCamera);
  const u = boatUniforms;
  u.uMirrorView.value.multiplyMatrices(mirrorCamera.projectionMatrix, mirrorCamera.matrixWorldInverse);
  u.tShadow.value = sunLamp.shadow.map ? sunLamp.shadow.map.texture : null;
  u.uBoatInverse.value.copy(boat.matrixWorld).invert();
  u.uBoat.value.set(m.x, m.z, Math.cos(m.heading), Math.sin(m.heading)); u.uBoatY.value = m.y; u.uWake.value = Math.min(1.3, m.speed / 3.6);
}

// ---- 海面に足すもの：航跡の泡・映り込み・影（makeWaterに渡す） ----
const BOAT_GLSL = `
  #include <packing>
  uniform sampler2D tMirror, tShadow; uniform mat4 uMirrorView, uShadow, uBoatInverse; uniform vec4 uBoat; uniform float uBoatY, uWake;
  vec2 toBoat(vec2 p) { vec2 d = p - uBoat.xy; return vec2(dot(d, uBoat.zw), dot(d, vec2(-uBoat.w, uBoat.z))); }   // x：船首の向き、y：横
  float hull(float x) { return x < -5.5 || x > 5.4 ? 0.0 : 1.72 * (1.0 - pow(clamp((x / 11.0 + 0.08) / 0.58, 0.0, 1.0), 2.35)); }
  float extraFoam(vec2 p) {
    vec2 b = toBoat(p); float side = abs(b.y), back = max(-5.2 - b.x, 0.0), bow = max(5.0 - b.x, 0.0);
    if (b.x > 7.0) return 0.0;
    float edge = (1.0 - smoothstep(0.0, 1.1, side - hull(b.x))) * (1.0 - smoothstep(4.6, 5.9, b.x)) * smoothstep(-6.5, -5.0, b.x);          // 船べりで砕ける波
    float arm = exp(-pow((side - 0.35 - bow * 0.34) / (0.28 + bow * 0.035), 2.0)) * smoothstep(0.0, 1.0, bow) * exp(-bow * 0.075);   // 船首から斜めに広がる波
    // 帯の縁と濃さを、まだらに崩す
    float rag = texture(tFoam, p / 13.0).g * 0.6 + texture(tFoam, p / 4.3).g * 0.4 - 0.57;
    // 船尾に残る泡の帯
    float w = 1.3 + back * 0.05, trail = 1.0 - smoothstep(0.0, w, side + rag * w * 1.8);
    trail *= (1.0 - smoothstep(-6.0, -4.6, b.x)) * exp(-back * 0.045) * clamp(1.1 + rag * 2.2, 0.0, 1.4);
    return (edge * mix(0.34, 0.76, smoothstep(0.5, 4.8, b.x)) + arm * 0.62 + trail * 0.72) * uWake;
  }
  // 船の作る波で、面が傾く
  vec2 extraSlope(vec2 p) {
    vec2 b = toBoat(p); float bow = max(5.2 - b.x, 0.0), ridge = abs(b.y) - 0.3 - bow * 0.34;
    float w = exp(-ridge * ridge / (0.5 + bow * 0.12)) * smoothstep(0.0, 2.0, bow) * exp(-bow * 0.04) * 0.24 * uWake;
    vec2 g = vec2(0.34, sign(b.y)) * cos(ridge * 2.4) * w;
    return vec2(g.x * uBoat.z - g.y * uBoat.w, g.x * uBoat.w + g.y * uBoat.z);
  }
  // 反射した光線が、船を通る縦の面に当たる点を求め、折り返したカメラの画像から色を引く
  vec4 extraReflection(vec3 p, vec3 r, float rough) {
    vec2 d = uBoat.xy - p.xz, e = normalize(uBoat.xy - cameraPosition.xz); float reach = dot(d, e) / max(dot(r.xz, e), 0.05);
    if (reach < 0.0 || length(d) > 60.0) return vec4(0.0);
    vec4 q = uMirrorView * vec4(vec3(p.x, uBoatY, p.z) + r * reach, 1.0); vec2 uv = q.xy / q.w * 0.5 + 0.5;
    if (q.w < 0.0 || any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return vec4(0.0);
    float blur = log2(max(rough * reach * float(textureSize(tMirror, 0).y) / q.w * 2.0, 1.0));
    vec4 c = textureLod(tMirror, uv, min(blur, 5.0));
    return vec4(c.rgb / max(c.a, 1e-3), c.a);
  }
  // 船体の内側には水面を描かない（船から見た位置に直し、輪切りの形より内側かどうかを調べる）
  bool extraHole(vec3 p) {
    vec3 b = (uBoatInverse * vec4(p, 1.0)).xyz;
    float drop = clamp((1.0 - b.y) / 1.65, 0.0, 1.0);                                    // 船べりから船底へ、どれだけ下がったか
    float x = b.x + 2.8 * clamp((b.x / 11.0 + 0.08) / 0.58, 0.0, 1.0) * drop;            // 船首は、下ほど後ろへ下がっている
    float wide = hull(x) * mix(0.72, 1.0, smoothstep(-6.6, -0.55, b.x));                 // 船べりの高さでの、幅の半分。船尾は少し細い
    wide *= pow(max(1.0 - pow(drop, 2.56), 0.0), 0.31) * 0.88;                           // 下ほど細くなる分。船体より少し内側に収める
    return b.x > -5.2 && abs(b.z) < wide - 0.05;
  }
  float extraShadow(vec3 p) {
    vec4 q = uShadow * vec4(p, 1.0); vec3 c = q.xyz / q.w; float sum = 0.0;
    if (any(lessThan(c, vec3(0.0))) || any(greaterThan(c, vec3(1.0)))) return 1.0;
    for (int i = 0; i < 9; i++) sum += step(c.z - 0.002, unpackRGBAToDepth(textureLod(tShadow, c.xy + (vec2(i % 3, i / 3) - 1.0) * 0.0012, 0.0)));
    return sum / 9.0;
  }
`;

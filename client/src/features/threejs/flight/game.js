// ---- ゲーム：輪を順にくぐって、島を一周する ----
const RING_R = 24; // 輪の半径（m）
const RINGS_AT = [14, 34, 47, 64, 88, 116, 152, 190, 226, 262]; // 道筋の何番目の点に置くか
const ringShape = new THREE.TorusGeometry(RING_R, 0.55, 20, 128);
const haloShape = new THREE.RingGeometry(RING_R * 0.55, RING_R * 1.5, 96, 1);
function makeRing(index) {
  const p = routePoint(index);
  const way = routePoint(index + 2).clone().sub(routePoint(index - 2)).normalize(); // くぐる向き
  const glow = new THREE.MeshBasicMaterial();
  // 輪の周りの、にじんだ光
  const halo = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color() } },
    vertexShader: `
      varying float vR;
      void main() {
        vR = length(position.xy);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying float vR; uniform vec3 uColor;
      void main() {
        float d = abs(vR - ${RING_R.toFixed(1)});
        gl_FragColor = vec4(uColor * (exp(-d * 0.9) * 0.5 + exp(-d * 0.28) * 0.12), 1.0);
      }`,
  });
  const group = new THREE.Group();
  group.add(new THREE.Mesh(ringShape, glow), new THREE.Mesh(haloShape, halo));
  group.position.copy(p);
  group.quaternion.setFromUnitVectors(V(0, 0, 1), way);
  scene.add(group);
  return { group, glow, halo, p, way, burst: 0 };
}
const rings = RINGS_AT.map(makeRing);

// ---- 状態：demo（自動操縦で飛んでいる）→ play（操縦している）→ done（最後の輪をくぐった） ----
const game = {
  state: 'demo',
  next: 0, // 次にくぐる輪の番号
  time: 0,
  score: 0,
  best: null, // いちばん短い時間
  message: '',
  messageTime: 0, // 文を、あと何秒出しておくか
  crash: 0, // 接触した直後が1。画面を暗くする濃さに使う
  quiet: 0, // 操作の無い時間
};
// 画面を見ずに遊ぶ人にも、出来事が伝わるようにする（読み上げソフトが読む、目に見えない文）
const voice = document.createElement('p');
voice.setAttribute('role', 'status');
voice.style.cssText =
  'position:absolute;width:1px;height:1px;overflow:hidden;' +
  'clip-path:inset(50%);white-space:nowrap';
document.body.appendChild(voice);
function say(text, seconds = 1.6) {
  game.message = voice.textContent = text;
  game.messageTime = seconds;
}
const START = 396; // ゲームを始める所（道筋の点の番号）
function startGame() {
  startOnRoute(START);
  Object.assign(game, { state: 'play', next: 0, time: 0, score: 0, crash: 0, quiet: 0 });
  for (const ring of rings) ring.burst = 0;
  rig.ready = false;
  setView({ r: 1, theta: 0, phi: LEVEL });
  canvas.style.touchAction = 'none'; // 遊んでいる間は、指の動きを操縦に使う（ページは動かさない）
  say('最初の輪へ');
}
function leaveGame(state) {
  game.state = state;
  canvas.style.touchAction = 'pan-y';
  keys.clear();
  Object.assign(stick, { id: null, from: null, x: 0, y: 0 });
  // 自動操縦が、いまの場所から続けられるように、道筋のいちばん近い点を探す
  const far = ROUTE_POINTS.map((p) => p.distanceToSquared(flight.p));
  routeAt = far.indexOf(Math.min(...far));
}

// ---- 判定：輪の面を、手前から奥へ抜けたか。1フレームで数m進むので、前の位置との間で調べる ----
const gap = V(0, 0, 0);
function passes(ring, from, to) {
  const a = gap.copy(from).sub(ring.p).dot(ring.way); // 輪の面より手前なら負、奥なら正
  const b = gap.copy(to).sub(ring.p).dot(ring.way);
  if (a >= 0 || b < 0) return null;
  return gap.copy(from).lerp(to, a / (a - b)).distanceTo(ring.p); // 抜けた点と、輪の中心の距離
}
function clearRing(off) {
  const points = off < RING_R * 0.35 ? 300 : 100; // 中央に近いほど高い得点
  const playing = game.state === 'play';
  rings[game.next].burst = 1;
  game.next++;
  game.score += points;
  if (game.next < rings.length) {
    if (playing) say(points === 300 ? '中央を通過 +300' : '通過 +100');
  } else if (playing) {
    game.best = Math.min(game.best ?? Infinity, game.time);
    leaveGame('done');
    say(`ゴール。${game.time.toFixed(1)}秒、${game.score}点`, 0);
  } else {
    Object.assign(game, { next: 0, score: 0 }); // 自動操縦では、何周でも回る
  }
}
const NEXT = new THREE.Color(0.1, 1.0, 0.78); // 次の輪の色と、その先の輪の色
const LATER = new THREE.Color(1.0, 0.62, 0.12);
function updateRings(from, to, dt, t) {
  const off = game.state === 'done' ? null : passes(rings[game.next], from, to);
  if (off !== null && off < RING_R) clearRing(off);
  else if (off !== null && off < RING_R * 6 && game.state === 'play') say('輪の外。向きを変えて、もう一度');
  rings.forEach((ring, i) => {
    const ahead = i - game.next;
    ring.burst = Math.max(0, ring.burst - dt * 1.3);
    // 次の輪は明滅させ、その先は暗くする。くぐった輪は、広がりながら消える
    const power = ahead < 0 ? ring.burst * 1.6 : ahead === 0 ? 0.8 + 0.2 * Math.sin(t * 5) : ahead > 2 ? 0.25 : 0.55;
    ring.group.visible = game.state !== 'done' && (ahead >= 0 || ring.burst > 0);
    ring.group.scale.setScalar(ahead < 0 ? 1 + (1 - ring.burst) * 1.4 : 1);
    const color = ahead === 0 ? NEXT : LATER;
    ring.glow.color.copy(color).multiplyScalar(9 * power);
    ring.halo.uniforms.uColor.value.copy(color).multiplyScalar(5 * power);
  });
}

// ---- 操縦：押している間だけ傾き、離すと水平に戻る。キーと、画面のドラッグのどちらでも動かせる ----
const KEY = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ShiftLeft: 'boost', ShiftRight: 'boost',
};
const keys = new Set(); // いま押されているキー
// 操縦に使っている指の番号・押さえ始めた所・そこからの倒し具合（-1〜1）
const stick = { id: null, from: null, x: 0, y: 0 };
canvas.addEventListener(
  'keydown',
  (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; // ブラウザの操作（Ctrlキーと文字キーなど）は、そのまま通す
    const playing = game.state === 'play';
    if (!playing && (e.code === 'Space' || e.code === 'Enter')) startGame();
    else if (playing && e.code === 'Escape') {
      leaveGame('demo');
      say('自動操縦に戻りました');
    } else if (playing && KEY[e.code]) keys.add(KEY[e.code]);
    else return;
    e.preventDefault();
    e.stopImmediatePropagation(); // 土台にある、視点を回す処理へ渡さない
  },
  true,
);
window.addEventListener('keyup', (e) => keys.delete(KEY[e.code]));
// 押したまま別の窓へ移ったときに、押しっぱなしになるのを防ぐ
window.addEventListener('blur', () => keys.clear());
// 押して始める。始める前のドラッグは、土台の「見回す」操作のまま残すので、動かさずに離したときだけ始める
let pressed = null;
canvas.addEventListener('pointerdown', (e) => {
  if (game.state !== 'play') pressed = [e.clientX, e.clientY];
  else if (!stick.from) Object.assign(stick, { id: e.pointerId, from: [e.clientX, e.clientY] });
});
canvas.addEventListener(
  'pointermove',
  (e) => {
    if (!stick.from) return;
    e.stopImmediatePropagation();
    if (e.pointerId !== stick.id) return; // 2本目の指が触れても、操縦は1本目のまま続ける
    stick.x = THREE.MathUtils.clamp((stick.from[0] - e.clientX) / 80, -1, 1);
    stick.y = THREE.MathUtils.clamp((stick.from[1] - e.clientY) / 80, -1, 1);
  },
  true,
);
canvas.addEventListener('pointerup', (e) => {
  if (pressed && Math.hypot(e.clientX - pressed[0], e.clientY - pressed[1]) < 8) startGame();
  pressed = null;
});
for (const type of ['pointerup', 'pointercancel']) {
  canvas.addEventListener(type, (e) => {
    if (e.pointerId === stick.id) Object.assign(stick, { id: null, from: null, x: 0, y: 0 });
  });
}
// キーとドラッグを足し合わせて、ほしい傾きと上昇の角度に直す
const want = { bank: 0, climb: 0 };
function readInput() {
  const held = (name) => (keys.has(name) ? 1 : 0);
  const clamp = THREE.MathUtils.clamp;
  want.bank = clamp(held('left') - held('right') + stick.x, -1, 1) * 1.2;
  want.climb = clamp(held('up') - held('down') + stick.y, -1, 1) * 0.55;
  return want;
}

// ---- 1フレームの進め方：入力 → 飛び方 → 輪の判定 → 衝突 ----
const before = V(0, 0, 0);
function updateGame(f, dt, t) {
  before.copy(f.p);
  if (game.state === 'play') {
    game.time += dt;
    f.power = ease(f.power, keys.has('boost') ? 1.25 : 0.8, 0.4, dt);
    steer(f, readInput(), dt);
    game.quiet = keys.size || stick.from ? 0 : game.quiet + dt;
  } else {
    f.power = 0.75;
    autopilot(f, dt);
  }
  stepFlight(f, dt);
  updateRings(before, f.p, dt, t);
  const height = f.p.y - Math.max(0, groundAt(f.p.x, f.p.z));
  if (game.state === 'play' && height < 2.2) retry(f);
  if (game.state === 'play' && game.quiet > 25) {
    leaveGame('demo');
    say('操作が無かったので、自動操縦に戻りました');
  }
  game.crash = Math.max(0, game.crash - dt * 1.5);
  game.messageTime -= dt;
}
// 地面か海に触れたら、直前の輪からやり直す。まだ1つもくぐっていなければ、始めた所へ戻す
function retry(f) {
  if (game.next === 0) startOnRoute(START, f);
  else {
    const { p, way } = rings[game.next - 1];
    f.p.copy(p);
    f.heading = Math.atan2(way.x, way.z);
    f.climb = Math.asin(way.y);
    Object.assign(f, { bank: 0, lift: 0.35, speed: 72 });
  }
  game.time += 5;
  game.crash = 1;
  rig.ready = false;
  say(`接触。5秒を足して、${game.next ? '直前の輪' : '始めの位置'}から`, 2.4);
}
canvas.setAttribute(
  'aria-label',
  '3Dの飛行ゲーム。スペースキーで始め、矢印キーで操縦する。シフトキーで加速、エスケープキーで自動操縦に戻る',
);

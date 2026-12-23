// ---- 組み立て：揚力係数・出力・重力を直接決めて、機体の動きを真横から見る ----
const params = {
  sun: 36, azimuth: 330, cover: 0.45, haze: 1, wind: 7, fetch: 60, swell: 0.8,
  thrust: 60, lift: 0.32, gravity: 9.8,
};
listen(params, (p) => {
  setFlightWeather(p);
  flight.power = p.thrust / 100;
  flight.gravity = p.gravity;
});
startWorld();

// 力の矢印。長さは、力の大きさに比例させる
const FORCES = [
  {
    name: '揚力', color: 0x37e08a, css: '#5cf0a5', text: [0, -12, 'center'],
    size: (f) => f.liftForce,
    way: (f, v) => v.set(-Math.sin(f.climb), Math.cos(f.climb), 0), // 進む向きと直角
  },
  {
    name: '重力', color: 0xff5a4d, css: '#ff9c92', text: [0, 14, 'center'],
    size: (f) => CRAFT.mass * f.gravity,
    way: (f, v) => v.set(0, -1, 0), // いつも真下
  },
  {
    name: '推力', color: 0x4da3ff, css: '#a2ceff', text: [-14, 0, 'right'],
    size: (f) => f.thrustForce,
    way: (f, v) => v.set(Math.cos(f.climb), Math.sin(f.climb), 0), // 進む向き
  },
  {
    name: '抗力', color: 0xffb52e, css: '#ffcd75', text: [14, 0, 'left'],
    size: (f) => f.dragForce,
    way: (f, v) => v.set(-Math.cos(f.climb), -Math.sin(f.climb), 0), // 進む向きの反対
  },
].map((force) => {
  // 機体に隠れないように、いつも手前へ描く
  const color = new THREE.Color(force.color).multiplyScalar(5);
  const paint = new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true });
  const group = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 16).translate(0, 0.5, 0), paint);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.75, 24).translate(0, 0.375, 0), paint);
  shaft.renderOrder = tip.renderOrder = 20;
  group.add(shaft, tip);
  scene.add(group);
  return { ...force, group, shaft, tip, dir: V(0, 1, 0), end: V(0, 0, 0) };
});
const UP = V(0, 1, 0);
function placeArrows(f) {
  for (const force of FORCES) {
    const long = force.size(f) / 3000; // 3,000Nを1mで表す
    force.way(f, force.dir);
    force.group.position.copy(plane.position);
    force.group.quaternion.setFromUnitVectors(UP, force.dir);
    force.shaft.scale.y = Math.max(0.01, long);
    force.tip.position.y = long;
    force.end.copy(plane.position).addScaledVector(force.dir, long + 0.9);
  }
}

// 通ってきた道筋を、0.2秒ごとの点でつなぐ
const PAST = 400;
const past = new THREE.BufferAttribute(new Float32Array(PAST * 3), 3);
const pathShape = new THREE.BufferGeometry().setAttribute('position', past);
const pathColor = new THREE.Color(0x9ff5dd).multiplyScalar(4);
const pathPaint = new THREE.LineBasicMaterial({ color: pathColor, transparent: true, opacity: 0.8 });
const path = new THREE.Line(pathShape, pathPaint);
path.frustumCulled = false;
scene.add(path);
let dots = 0;
let sinceDot = 0;
function drawPath(f, dt) {
  sinceDot += dt;
  if (sinceDot < 0.2) return;
  if (dots === PAST) past.array.copyWithin(0, 3, dots-- * 3); // いっぱいになったら、いちばん古い点を捨てる
  sinceDot = 0;
  past.setXYZ(dots++, f.p.x, f.p.y, f.p.z);
  pathShape.setDrawRange(0, dots);
  past.needsUpdate = true;
}

function restart() {
  Object.assign(flight, { speed: 70, climb: 0, heading: Math.PI / 2, bank: 0, lift: params.lift });
  flight.p.set(-5200, 420, -3600);
  dots = 0;
}
restart();
// 真横から見る。ドラッグや矢印キーで、回り込める
Object.assign(view, { minR: 9, maxR: 60, maxPhi: 2.2, drift: 0 });
setView({ r: 19.5, theta: Math.PI + 0.1, phi: 1.5 });
canvas.setAttribute('aria-label', '飛んでいる機体と、4つの力の矢印。矢印キーで視点を回し、プラスとマイナスのキーで近づく・離れる');
onFrame.push((t, dt, real) => {
  prepareWorld(t, dt);
  flight.lift = ease(flight.lift, params.lift, 0.25, dt);
  stepFlight(flight, dt);
  // 海に着くか、遠くへ離れたら、初めから
  if (flight.p.y < 25 || flight.p.y > 1500 || flight.p.x > 5200) restart();
  posePlane(flight, dt);
  placeArrows(flight);
  drawPath(flight, dt);
  view.target.copy(plane.position);
  view.target.y -= 0.7;
  placeCamera(real);
  finishWorld(dt);
});

// 力の名前と大きさ、いまの釣り合いを、画面に書く
const spot = V(0, 0, 0);
function forceLabel({ name, css, size, end, text: [dx, dy, align] }, { w, h, small, edge, wide }) {
  spot.copy(end).project(camera);
  const x = (spot.x * 0.5 + 0.5) * w + dx;
  const y = (0.5 - spot.y * 0.5) * h + (small && dx ? 24 : dy); // 狭い画面では、横の矢印の下に書く
  const text = `${name} ${(Math.round(size(flight) / 10) * 10).toLocaleString()} N`;
  const font = small ? 11 : 13;
  pen.font = `700 ${font}px ${FONT}`;
  const long = pen.measureText(text).width + 14;
  const left = { center: x - long / 2, right: x - long + 7, left: x - 7 }[align];
  const inner = edge + wide + 6; // 左右の計器に重ならない所まで寄せる
  const at = THREE.MathUtils.clamp(left, inner, w - inner - long);
  box(at, y - 11, long, 22, 5);
  label(text, at + 7, y + 1, font, css, 'left', 700);
}
function balance(f) {
  const extra = f.liftForce - CRAFT.mass * f.gravity * Math.cos(f.climb);
  if (Math.abs(extra) < 400) return '揚力と重力がほぼつり合い、まっすぐ進む';
  return extra > 0 ? '揚力が勝ち、進む向きが上へ曲がっていく' : '重力が勝ち、進む向きが下へ曲がっていく';
}
onScreen.push(() => {
  const area = beginHud();
  const { w, h, small } = area;
  FORCES.forEach((force) => forceLabel(force, area));
  tape({ ...area, side: -1, title: '速度', unit: 'km/h', value: flight.speed * 3.6 });
  tape({ ...area, side: 1, title: '高度', unit: 'm', value: flight.p.y });
  const rise = flight.speed * Math.sin(flight.climb);
  const text = balance(flight);
  pen.font = `600 ${small ? 11 : 13}px ${FONT}`;
  const long = pen.measureText(text).width + 28;
  box(w / 2 - long / 2, h - 60, long, 50, 8);
  label(`1秒に ${rise >= 0 ? '+' : ''}${rise.toFixed(1)} m`, w / 2, h - 45, small ? 14 : 16, INK, 'center', 700);
  label(text, w / 2, h - 23, small ? 11 : 13, INK, 'center');
});

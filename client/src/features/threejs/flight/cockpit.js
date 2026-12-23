// ---- 風防：胴体の上の線に縁を合わせた、透明な曲面 ----
// 胴体の上側の、横の位置xでの高さ
function bodyTopAt(z, x) {
  const [half, top, bottom, square] = bodyShape(z);
  const mid = (top + bottom) / 2;
  return mid + (top - mid) * Math.max(0, 1 - Math.abs(x / half) ** square) ** (1 / square);
}
const canopyPoint = (z, v) => {
  const [half, high] = canopyShape(z);
  const a = v * Math.PI;
  const base = bodyTopAt(z, half) + 0.004;
  return [Math.cos(a) * half, base + Math.sin(a) ** 0.85 * (bodyShape(z)[1] + high - base), z];
};
// ガラスは、向こうの景色を少し暗くした上に、映り込みを足す。ふつうの半透明だと、映り込みまで薄くなる
const glassy = new THREE.MeshPhysicalMaterial({
  color: 0x000000,
  roughness: 0.02,
  opacity: 0.16,
  side: THREE.DoubleSide,
  depthWrite: false,
  transparent: true,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor, // 映り込みは、そのままの明るさで足す
  blendDst: THREE.OneMinusSrcAlphaFactor, // 向こうの景色は、opacityの分だけ暗くする
});
const canopy = addTo(plane, surface(72, 40, (u, v) => canopyPoint(lerp(1.42, -1.75, u), v)), glassy);
canopy.castShadow = canopy.receiveShadow = false;
canopy.renderOrder = 5;
// 枠。横に2本、縁に沿って左右に1本ずつ
const steps = (n, at) => Array.from({ length: n }, (_, i) => V(...at(i / (n - 1))));
addTo(plane, tube(steps(25, (t) => canopyPoint(0.86, t)), 60, 0.017), whitePaint);
addTo(plane, tube(steps(25, (t) => canopyPoint(-0.62, t)), 60, 0.013), whitePaint);
for (const side of [0, 1]) {
  addTo(plane, tube(steps(30, (t) => canopyPoint(lerp(1.4, -1.72, t), side)), 80, 0.024), whitePaint);
}

// ---- 計器盤：2Dの画像に描いて、板に貼る。値は飛び方の計算から渡す ----
// atは盤の上の位置（幅と高さに対する割合）、needleは値から求めた針の角度（真上が0、時計回り）
const DIALS = [
  { at: [0.12, 0.29], name: '回転', needle: (f) => f.power * 4.6 - 2.3 },
  { at: [0.31, 0.29], name: 'km/h', needle: (f) => ((f.speed * 3.6) / 450) * 5.2 - 2.6 },
  { at: [0.5, 0.29], under: attitude },
  { at: [0.69, 0.29], name: '高度(m)', needle: (f) => ((f.height % 1000) / 1000) * Math.PI * 2 },
  { at: [0.88, 0.29], name: '出力', needle: (f) => f.power * 4 - 2 },
  { at: [0.215, 0.73], name: '旋回', needle: (f) => -f.turn * 1.5 },
  { at: [0.405, 0.73], over: compassCard },
  { at: [0.595, 0.73], name: '昇降', needle: (f) => riseOf(f) * 2.4 - Math.PI / 2 },
  { at: [0.785, 0.73], name: '秒', needle: (f) => (f.time / 60) * Math.PI * 2 },
];
const riseOf = (f) => THREE.MathUtils.clamp((f.speed * Math.sin(f.climb)) / 25, -1, 1);
const AT_REST = { speed: 70, climb: 0, bank: 0, heading: 0, power: 0.6, height: 200, turn: 0, time: 0 };
function drawGauges(g, w, h, f = AT_REST) {
  const R = w * 0.078;
  g.fillStyle = '#1a1d20';
  g.fillRect(0, 0, w, h);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const { at, name, needle, under, over } of DIALS) {
    g.save();
    g.translate(at[0] * w, at[1] * h);
    g.fillStyle = '#050607';
    g.beginPath();
    g.arc(0, 0, R, 0, 7);
    g.fill();
    if (under) under(g, R, f);
    if (over) over(g, R, f);
    else ticks(g, R);
    if (name) {
      g.fillStyle = '#9aa19c';
      g.font = `600 ${R * 0.24}px sans-serif`;
      g.fillText(name, 0, R * 0.5);
    }
    if (needle) {
      g.rotate(needle(f));
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.moveTo(-3.5, R * 0.18);
      g.lineTo(3.5, R * 0.18);
      g.lineTo(1.5, -R * 0.8);
      g.lineTo(-1.5, -R * 0.8);
      g.fill();
    }
    g.restore();
  }
}
function ticks(g, R) {
  g.strokeStyle = '#d9dcd8';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const inner = i % 6 ? 0.86 : 0.76;
    g.lineWidth = i % 6 ? 2 : 4;
    g.beginPath();
    g.moveTo(Math.cos(a) * R * inner, Math.sin(a) * R * inner);
    g.lineTo(Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95);
    g.stroke();
  }
}
// 姿勢：空と地面の境が、傾きと上昇の角度に合わせて動く
function attitude(g, R, f) {
  g.save();
  g.clip();
  g.rotate(f.bank);
  g.translate(0, f.climb * R * 1.6);
  g.fillStyle = '#4c86b8';
  g.fillRect(-R * 2, -R * 3, R * 4, R * 3);
  g.fillStyle = '#6d4a2c';
  g.fillRect(-R * 2, 0, R * 4, R * 3);
  g.fillStyle = '#eef0ee';
  g.fillRect(-R * 2, -1.5, R * 4, 3);
  g.restore();
  g.fillStyle = '#e8b92a';
  g.fillRect(-R * 0.62, -2.5, R * 0.4, 5);
  g.fillRect(R * 0.22, -2.5, R * 0.4, 5);
  g.fillRect(-4, -4, 8, 8);
}
// 方位：目盛りの盤ごと回す。上の三角が、いま向いている方角
function compassCard(g, R, f) {
  g.save();
  g.rotate(f.heading - Math.PI);
  ticks(g, R);
  g.fillStyle = '#d9dcd8';
  g.font = `700 ${R * 0.34}px sans-serif`;
  for (const letter of ['N', 'E', 'S', 'W']) {
    g.fillText(letter, 0, -R * 0.55);
    g.rotate(Math.PI / 2);
  }
  g.restore();
  g.fillStyle = '#e8b92a';
  g.beginPath();
  g.moveTo(0, -R * 0.92);
  g.lineTo(-6, -R * 0.68);
  g.lineTo(6, -R * 0.68);
  g.fill();
}
const panel = matte(0xffffff, 0.6);
panel.map = canvasTexture(1024, 512, drawGauges);
function updateGauges(values) {
  const { image } = panel.map;
  drawGauges(image.getContext('2d'), image.width, image.height, values);
  panel.map.needsUpdate = true;
}
addTo(plane, new THREE.PlaneGeometry(0.78, 0.36).rotateY(Math.PI), panel, 0, 0.55, 0.66);

// ---- 操縦席の内側・計器盤の上の覆い・座席・乗っている人 ----
const inside = matte(0x23282b, 0.85);
const rubber = matte(0x15161a, 0.85);
const leather = matte(0x4a2f20, 0.6);
const suit = matte(0x46523f, 0.9);
inside.side = rubber.side = THREE.DoubleSide;
const tub = surface(32, 24, (u, v) => {
  const z = lerp(COCKPIT[0] + 0.04, COCKPIT[1] - 0.04, u);
  const a = v * Math.PI;
  const half = canopyShape(z)[0] + 0.01;
  const x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.5 * half;
  return [x, bodyTopAt(z, half - 0.02) - Math.sin(a) ** 0.5 * 0.62, z];
});
const hood = surface(12, 24, (u, v) => {
  const a = v * Math.PI;
  const z = lerp(1.1, 0.6, u);
  return [Math.cos(a) * 0.42, bodyShape(z)[1] - 0.03 + Math.sin(a) ** 0.6 * lerp(0.02, 0.09, u), z];
});
addTo(plane, tub, inside);
addTo(plane, hood, rubber);
addTo(plane, new THREE.BoxGeometry(0.46, 0.78, 0.09), leather, 0, 0.58, -0.62).rotation.x = -0.16;
const pilot = new THREE.Group(); // 自分の目の位置から見るときは、隠す
plane.add(pilot);
const chest = new THREE.CapsuleGeometry(0.17, 0.3, 8, 20).scale(1.2, 1, 0.85);
const arm = new THREE.CapsuleGeometry(0.052, 0.34, 6, 12);
const helmet = new THREE.SphereGeometry(0.135, 32, 24);
const [visorFrom, visorWide, visorTop, visorTall] = [0.16, 0.68, 0.34, 0.26].map((v) => v * Math.PI);
const visor = new THREE.SphereGeometry(0.139, 32, 16, visorFrom, visorWide, visorTop, visorTall);
addTo(pilot, chest, suit, 0, 0.5, -0.38);
for (const s of [-1, 1]) addTo(pilot, arm, suit, s * 0.2, 0.46, -0.14).rotation.x = 1.0;
addTo(pilot, helmet, glossy({ color: 0xe4e6e2 }), 0, 0.93, -0.36);
addTo(pilot, visor, glossy({ color: 0x08090a, roughness: 0.05 }), 0, 0.93, -0.36);

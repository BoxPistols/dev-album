// ---- 3つのデータ：位置はm。北西の角を(0, 0)、南東の角を(1000, 1000)とする ----
const CELL = SIZE * M_PER_UNIT / (N - 1);          // 格子の目の間隔（約3.9m）
const SWATH = 12, NEED = 5;                        // 漁船が1回に測る幅と、必要な水深（m）
// 範囲は、西の端・北の端・東西の幅・南北の長さの順に書く
const AREA = [300, 420, 300, 500];                 // 測量船が、昨年に測った範囲
const ZONE = [402, 560, 56, 128];                  // 判定する区画：港口の航路
const within = ([west, north, wide, long], x, z) =>
  x >= west && x <= west + wide && z >= north && z <= north + long;
const corners = ([west, north, wide, long]) => [
  [west, north], [west + wide, north], [west + wide, north + long],
  [west, north + long], [west, north],
];
const where = (i) => [i % N * CELL, Math.floor(i / N) * CELL];       // 目の番号から、位置へ
const actual = depth.slice();                      // 船が測ると分かる、実際の水深
// 昨年の測量の後に、港口へたまった土砂の厚さ。今年測った、漁船の値にだけ表れる
const silt = (x, z) => 2.5 * Math.exp(-((x - 440) ** 2 / 1600 + (z - 660) ** 2 / 3500));
// 推定の元にする斜面：岸から離れるほど深い
const slope = Float32Array.from(depth, (_, i) => {
  const [x, z] = where(i).map((m) => m / 1000);
  return 1 + 26 * near01((shoreAt(x) - z) / 0.8);
});

// ---- 漁船の航跡：1日に1往復。港を出て、漁場で折り返しながら網を引き、港へ戻る ----
const GROUNDS = [[620, 420], [240, 350], [760, 330], [470, 170], [150, 560], [840, 600]];
const trips = Array.from({ length: 90 }, (_, day) => {
  const random = (k) => hash(day + 1, k) - 0.5;    // -0.5〜0.5。日ごとに、いつも同じ値になる
  const [gx, gz] = GROUNDS[day % 6].map((m, k) => m + random(k) * 80);
  const angle = random(2) * 0.8, cos = Math.cos(angle), sin = Math.sin(angle);
  const laps = [[-80, -30], [80, -30], [80, 0], [-80, 0], [-80, 30], [80, 30]]
    .map(([along, aside]) => [gx + along * cos - aside * sin, gz + along * sin + aside * cos]);
  const berth = [376 + day % 9 * 13, 846];
  const [out, back] = [3, 4].map((k) => 433 + random(k) * 34);       // 港口を通る位置
  const route = [berth, [out, 655], [out, 600], ...laps, [back, 600], [back, 655], berth];
  const curve = new THREE.CatmullRomCurve3(
    route.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'
  );
  return curve.getSpacedPoints(Math.ceil(curve.getLength() / 4));    // 約4mごとの点
});
// 航跡の左右6m以内にある目に、最初に測った日を書く。255は、まだ測っていない目
const firstDay = new Uint8Array(N * N).fill(255), reach = Math.ceil(SWATH / 2 / CELL);
trips.forEach((points, day) => points.forEach(({ x, z }) => {
  const cx = Math.round(x / CELL), cz = Math.round(z / CELL);
  for (let iz = cz - reach; iz <= cz + reach; iz++) {
    for (let ix = cx - reach; ix <= cx + reach; ix++) {
      if (Math.hypot(ix * CELL - x, iz * CELL - z) > SWATH / 2) continue;
      firstDay[iz * N + ix] = Math.min(firstDay[iz * N + ix], day);
    }
  }
}));

// ---- 重ね合わせと判定：格子の目ごとに、使う値と出どころを決める ----
const BOAT = 0, SURVEY = 1, GUESS = 2, NONE = 3;   // 漁船・測量船・推定・陸
const source = new Uint8Array(N * N), diff = new Float32Array(N * N);
let count, worst;                                  // 出どころごとの目の数と、区画で最も浅い所
function merge(days) {
  count = [0, 0, 0, 0];
  worst = { d: Infinity };
  for (let i = 0; i < N * N; i++) {
    const [x, z] = where(i);
    source[i] = Number.isNaN(actual[i]) ? NONE
      : firstDay[i] < days ? BOAT : within(AREA, x, z) ? SURVEY : GUESS;
    count[source[i]]++;
    diff[i] = 0;
    if (source[i] >= GUESS) continue;              // 推定した目は、判定に使わない
    const d = source[i] === BOAT ? actual[i] - silt(x, z) : actual[i];
    diff[i] = d - slope[i];                        // 測った値と、斜面との差
    if (within(ZONE, x, z) && d < worst.d) worst = { d, x, z, from: source[i] };
  }
  // 推定した目：上下左右の平均を取ることをくり返し、測った所での差を、まわりへなめらかに広げる
  for (let pass = 0; pass < 40; pass++) {
    for (let iz = 1; iz < N - 1; iz++) for (let ix = 1; ix < N - 1; ix++) {
      const i = iz * N + ix;
      if (source[i] !== GUESS) continue;
      diff[i] = (diff[i - 1] + diff[i + 1] + diff[i - N] + diff[i + N]) / 4;
    }
  }
  for (let i = 0; i < N * N; i++) if (source[i] !== NONE) depth[i] = slope[i] + diff[i];
}

// ---- 海底の絵：1枚のcanvasに描いて、地形へ貼る。目盛りをmに合わせ、線の太さもmで決める ----
const TEAL = '#00897b', AMBER = '#d99a1c';         // 漁船の色と、測量船の色
const sheet = document.createElement('canvas'), g = sheet.getContext('2d');
sheet.width = sheet.height = 2048;
const perCell = sheet.width / N;                   // 格子の目1つに、絵の8画素を割り当てる
g.setTransform(perCell / CELL, 0, 0, perCell / CELL, perCell / 2, perCell / 2);
g.lineJoin = g.lineCap = 'round';
const picture = new THREE.CanvasTexture(sheet);
Object.assign(picture, { flipY: false, colorSpace: THREE.SRGBColorSpace, anisotropy: 8 });
const line = (points) => new Path2D(`M${points.map((p) => p.join(' ')).join('L')}`);
const tracks = trips.map((points) => line(points.map(({ x, z }) => [x, z])));
function stroke(path, width, color) {
  g.lineWidth = width;
  g.strokeStyle = color;
  g.stroke(path);
}
function paint(days) {
  const past = tracks.slice(0, days), [west, north, wide, long] = AREA;
  g.fillStyle = '#cdd3d5';                         // 推定：灰色の地に、20mおきの斜線
  g.fillRect(-10, -10, 1020, 1020);
  for (let x = -1000; x < 1000; x += 20) {
    stroke(line([[x, 0], [x + 1000, 1000]]), 3, '#8f9ba1');
  }
  g.fillStyle = AMBER;                             // 測量船：20mおきに往復した、平行な線
  g.fillRect(west, north, wide, long);
  for (let x = west + 10; x < west + wide; x += 20) {
    stroke(line([[x, north], [x, north + long]]), 1.5, '#b57a0c');
  }
  for (const track of past) stroke(track, SWATH, TEAL);              // 漁船：測れた幅（12m）
  past.forEach((track, day) => {                   // 船が通った線：最近の10日分を明るくする
    stroke(track, 1.6, day < days - 10 ? '#00746a' : '#b4f0e6');
  });
  stroke(line(corners(AREA)), 3.5, '#5f3f00');     // 測量船の範囲の境目
  picture.needsUpdate = true;
}

// ---- 組み立て：水を抜いた港の模型。水面の高さは、ガラスのような幕と、縁の線で示す ----
const params = { days: 30 };
merge(params.days);
const terrain = buildTerrain(
  new THREE.MeshStandardMaterial({ map: picture, vertexColors: true, roughness: 0.9 })
);
terrain.material.aoMap = null;                     // 形が変わるので、くぼみの暗さの画像は外す
const tones = new THREE.BufferAttribute(new Float32Array(N * N * 3), 3);
terrain.geometry.setAttribute('color', tones);
scene.add(terrain, buildSides());
const [seaGlass, zoneGlass] = [0.3, 0.15].map((opacity) => new THREE.MeshBasicMaterial({
  color: 0x8fd0ea, opacity, transparent: true, side: THREE.DoubleSide, depthWrite: false,
}));
// 影を落とさない、透明な幕。線は[x, 上のy, z, 下のy]の並び
function glassWall(line, material) {
  const wall = buildWall(line, material);
  wall.castShadow = false;
  return wall;
}
// 点を直線で結ぶ、細い管。最後の0は、角を丸めない指定
function tube(points, radius, material) {
  const path = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0);
  const pieces = Math.ceil(path.getLength() * 40);                   // 約2.5mごとに区切る
  return new THREE.Mesh(new THREE.TubeGeometry(path, pieces, radius, 8), material);
}
const rim = [[0, shoreAt(0)], [0, 0], [1, 0], [1, shoreAt(1)]].map(([x, z]) => place(x, z));
scene.add(glassWall(rim.map((p) => [p.x * 0.998, 0, p.z * 0.998, -1.8]), seaGlass));
scene.add(tube(rim, 0.012, new THREE.MeshBasicMaterial({ color: 0xffffff })));

// ---- 区画：海底に沿う枠と、水面までの幕。最も浅い所に、球を置く ----
const outline = new THREE.Path(corners(ZONE).map((p) => new THREE.Vector2(...p)));
const steps = outline.getSpacedPoints(92).map((p) => [p.x, p.y]);    // 4mおきの点
const alarm = new THREE.MeshBasicMaterial(), zone = new THREE.Group();
const spot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 16), alarm);
scene.add(zone, spot);
function drawZone() {
  for (const { geometry } of zone.children) geometry.dispose();
  zone.clear();
  const bed = steps.map(([x, z]) => {
    const i = Math.round(z / CELL) * N + Math.round(x / CELL);
    return place(x / 1000, z / 1000, heightOf(depth[i]) + 0.01);
  });
  zone.add(glassWall(bed.map((p) => [p.x, 0, p.z, p.y]), zoneGlass));
  zone.add(tube(bed, 0.028, alarm), tube(bed.map((p) => p.clone().setY(0)), 0.02, alarm));
  spot.position.copy(place(worst.x / 1000, worst.z / 1000, heightOf(worst.d)));
}

// ---- 画面に重ねる物：判定のラベルと引き出し線、出どころの凡例 ----
document.body.insertAdjacentHTML('beforeend', `
  <style>
    .card { position: fixed; left: 8px; padding: 6px 10px; border-radius: 8px; color: #16242c;
      background: rgba(255, 255, 255, .92); font: 12px/20px system-ui, sans-serif; }
    #leader { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none;
      stroke: #16242c; stroke-width: 1.5; }
    #verdict i { padding: 1px 6px; border-radius: 4px; color: #fff; font-style: normal; }
    #legend div { display: flex; gap: 2px; margin: 3px 0; }
    #legend div i { height: 8px; border-radius: 2px; }
    #legend span i { display: inline-block; width: 14px; height: 14px; margin-right: 5px;
      border-radius: 3px; vertical-align: -2px; }
    #legend span + span { margin-left: 12px; }
  </style>
  <svg id="leader"><path /></svg>
  <div class="card" id="verdict" style="top: 8px" role="status"></div>
  <div class="card" id="legend" style="bottom: 8px"></div>`);
const [verdict, legend] = ['verdict', 'legend'].map((id) => document.getElementById(id));
const leader = document.querySelector('#leader path');
const FILLS = [
  TEAL, AMBER, 'repeating-linear-gradient(135deg, #cdd3d5 0 3px, #8f9ba1 3px 5px)',
];
function report(days) {
  const short = worst.d < NEED, tint = short ? '#b42318' : '#1f6f43';
  alarm.color.set(tint);
  verdict.innerHTML = `
    <b>航路（港口） <i style="background:${tint}">${short ? '水深不足' : '確保'}</i></b><br>
    最浅${worst.d.toFixed(1)}m／必要${NEED.toFixed(1)}m<br>
    ${worst.from === BOAT ? `漁船の値で判定（${days}日分）` : '測量船の値で判定（昨年）'}`;
  const [boat, survey] = count.map((n) => Math.round(n / (N * N - count[NONE]) * 100));
  const shares = [boat, survey, 100 - boat - survey], names = ['漁船', '測量船', '推定'];
  const bar = shares.map((n, k) => `<i style="flex:${n};background:${FILLS[k]}"></i>`);
  legend.innerHTML = `<div>${bar.join('')}</div>` + shares.map((n, k) =>
    `<span><i style="background:${FILLS[k]}"></i>${names[k]} ${n}%</span>`).join('');
}
// 引き出し線：ラベルの下の辺から、最も浅い所まで
onFrame.push(() => {
  camera.updateMatrixWorld();
  const p = spot.position.clone().project(camera), box = verdict.getBoundingClientRect();
  const { left, top, width, height } = canvas.getBoundingClientRect();
  const x = left + (p.x + 1) / 2 * width, y = top + (1 - p.y) / 2 * height;
  leader.setAttribute('d', `M${Math.min(x, box.right - 8)} ${box.bottom}L${x} ${y}`);
});

setFloor(BASE_Y);
sun.position.set(5.2, 6, -5.6);                    // 沖から見るので、太陽も沖の側へ移す
Object.assign(view, { theta: -2.4, phi: 0.82 });
fitView(SIZE, 0.8, BASE_Y, 0.88);
listen(params, ({ days }) => {
  merge(days);
  paint(days);
  const { position } = terrain.geometry.attributes;
  depth.forEach((d, i) => {
    const light = 1 - 0.45 * near01((d || 0) / 28);                  // 深いほど暗くする
    position.setY(i, heightOf(d));
    tones.setXYZ(i, light, light, light);
  });
  position.needsUpdate = tones.needsUpdate = true;
  terrain.geometry.computeVertexNormals();
  drawZone();
  report(days);
  renderer.shadowMap.needsUpdate = true;
});

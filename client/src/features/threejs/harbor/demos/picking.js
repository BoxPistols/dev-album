// ---- 組み立て：水深の色を塗った地形と、陸の板 ----
const NEED = 5;                                    // 船が通るのに必要な水深（m）
const CELL = SIZE * M_PER_UNIT / (N - 1);          // 格子の目の間隔（m）
const model = new THREE.Group();                   // 高さの強調は、このまとまりごと縦に伸ばす
scene.add(model);
const terrain = buildTerrain(
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })
);
paintByDepth(terrain.geometry);
// 陸には水深の値が無い。岸の線で切り抜いた板を載せ、港の入り江だけは奥まで空けておく
const coastline = Array.from({ length: 201 }, (_, k) => {
  const x = k / 200;
  return [x, x > 0.34 && x < 0.52 ? 0.88 : shoreAt(x)];
});
const plan = new THREE.Shape([...coastline, [1, 1], [0, 1]]
  .map(([x, z]) => new THREE.Vector2((x - 0.5) * SIZE, (0.5 - z) * SIZE)));
const slab = new THREE.Mesh(
  new THREE.ExtrudeGeometry(plan, { depth: 0.1, bevelEnabled: false }).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0xd8d1c1, roughness: 0.9 })
);
slab.position.y = -0.05;
slab.castShadow = slab.receiveShadow = true;
model.add(terrain, buildSides(), slab);

// ---- 画面に重ねる物：読み取り欄・断面図・3Dの点に付いて動くラベル ----
document.body.insertAdjacentHTML('beforeend', `
  <style>
    .card, .tag { position: fixed; border-radius: 8px; background: rgba(255, 255, 255, .92);
      color: #16242c; font: 12px/20px system-ui, sans-serif; }
    .card { padding: 6px 10px; z-index: 1; }       /* 3Dの点に付いて動くラベルより、手前に置く */
    .tag { left: 0; top: 0; padding: 0 8px; font-weight: 600; white-space: nowrap;
      pointer-events: none; }
    .dark { background: #16242c; color: #fff; }
    .bare { background: none; color: #5d5648; }
    #chart { display: block; }
    #chart text { fill: #33444d; stroke: #fff; stroke-width: 3px; paint-order: stroke; }
    #slider { position: absolute; left: 38px; bottom: 28px; width: calc(100% - 50px);
      height: 108px; opacity: 0; cursor: ew-resize; }
    #figure:has(:focus-visible) { outline: 3px solid #1f5cdb; }
  </style>
  <div class="card" style="left: 8px; top: 8px">
    <b id="readout" role="status"></b><p id="guide"></p>
  </div>
  <div class="card" id="figure" style="right: 8px; bottom: 8px">
    <p id="caption"></p>
    <svg id="chart" role="img" aria-labelledby="caption"></svg>
    <input id="slider" type="range" min="0" aria-label="断面の上の位置">
  </div>`);
const [readout, guide, figure, caption, chart, slider] = [
  'readout', 'guide', 'figure', 'caption', 'chart', 'slider',
].map((id) => document.getElementById(id));
const tags = [];
function addTag(look, text = '', at = new THREE.Vector3()) {
  const el = document.createElement('span'), tag = { el, at };
  Object.assign(el, { className: `tag ${look}`, textContent: text });
  document.body.append(el);
  tags.push(tag);
  return tag;
}
onFrame.push(() => {
  camera.updateMatrixWorld();
  const box = canvas.getBoundingClientRect();
  for (const { el, at } of tags) {                 // 3Dの位置を、画面の位置へ直す
    const p = at.clone().project(camera);          // canvasの端が-1と1になる座標
    const x = box.left + (p.x + 1) / 2 * box.width, y = box.top + (1 - p.y) / 2 * box.height;
    el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
  }
});

// ---- 画面の点 → 3Dの線 → 地形との交点 → 格子の目 ----
const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
const cellOf = (v) => Math.round((v / SIZE + 0.5) * (N - 1));   // 3Dの位置から、目の番号へ
function pickCell(e) {
  // 1. 画面の座標を、左下が(-1, -1)、右上が(1, 1)の座標に直す
  const box = canvas.getBoundingClientRect();
  ndc.x = (e.clientX - box.left) / box.width * 2 - 1;
  ndc.y = -((e.clientY - box.top) / box.height) * 2 + 1;
  // 2. カメラから、その点を通って奥へ伸びる線を作る
  raycaster.setFromCamera(ndc, camera);
  // 3. 地形との交点を、近い順に得る
  const hit = raycaster.intersectObject(terrain)[0];
  // 4. 交点のxとzを、格子の目の番号に直す
  return hit && { ix: cellOf(hit.point.x), iz: cellOf(hit.point.z) };
}

// ---- 地点の印：水面に浮かぶ旗と、海底まで下ろした綱。綱の長さが水深になる ----
// 印は、影の側でも色が読めるように、少し自分で光らせる
const [orange, white, ink, gray] = [0xe8590c, 0xffffff, 0x16242c, 0x7d7565].map(
  (color) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.4 })
);
function mark(geo, material, parent, castShadow = true) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = castShadow;
  parent.add(mesh);
  return mesh;
}
const buoy = new THREE.Group();
buoy.rotation.y = 0.6;
scene.add(buoy);
mark(new THREE.SphereGeometry(0.11, 24, 16), orange, buoy);
mark(new THREE.CylinderGeometry(0.018, 0.018, 0.75, 8).translate(0, 0.37, 0), white, buoy);
mark(new THREE.BoxGeometry(0.42, 0.26, 0.012).translate(0.21, 0.61, 0), orange, buoy);
const cord = new THREE.CylinderGeometry(0.018, 0.018, 1, 8).translate(0, -0.5, 0);
const rope = mark(cord, white, model), spotTag = addTag('');
const depthText = (d) => (Number.isNaN(d) ? '陸' : `水深${d.toFixed(1)}m`);
let spot;
function readSpot(cell) {
  spot = cell;
  const d = depth[cell.iz * N + cell.ix];          // 表示の高さではなく、元のデータを読む
  const eastward = Math.round(cell.ix * CELL), northward = Math.round((N - 1 - cell.iz) * CELL);
  buoy.position.set(across(cell.ix), 0, across(cell.iz));
  rope.position.copy(buoy.position);
  rope.scale.y = -heightOf(d);
  spotTag.at.copy(buoy.position).setY(0.8);
  spotTag.el.textContent = depthText(d);
  readout.textContent = `東${eastward}m・北${northward}m：${depthText(d)}`;
  renderer.shadowMap.needsUpdate = true;
}

// ---- 断面：2点の間を、格子の目と同じ細かさに分けて、水深を読む ----
// 目と目の間は、周りの4つの目の値を割合で混ぜる（双線形補間）。混ぜる目が1つでも陸なら、NaNになる
function depthBetween(x, z) {
  const ix = Math.min(N - 2, Math.floor(x)), iz = Math.min(N - 2, Math.floor(z));
  const u = x - ix, v = z - iz;
  // 割合が0の目は混ぜない。0 * NaNもNaNなので、混ぜると、海の目の値まで消える
  const mix = (a, b, t) => (t === 0 ? a : t === 1 ? b : a * (1 - t) + b * t);
  const row = (k) => mix(depth[k * N + ix], depth[k * N + ix + 1], u);
  return mix(row(iz), row(iz + 1), v);
}
function readLine(a, b) {
  const cells = Math.hypot(b.ix - a.ix, b.iz - a.iz), count = Math.ceil(cells);
  return Array.from({ length: count + 1 }, (_, k) => {
    const x = a.ix + (b.ix - a.ix) * k / count, z = a.iz + (b.iz - a.iz) * k / count;
    const d = depthBetween(x, z);
    const y = Number.isNaN(d) ? 0.06 : heightOf(d);              // 陸では、板の上に描く
    const at = new THREE.Vector3(across(x), y, across(z));
    return { m: cells * CELL * k / count, d, at };
  });
}
// 必要な水深に足りない区間を、[始まり, 終わり]の番号にまとめる
function shallowRuns(points) {
  const found = [];
  for (let k = 1; k < points.length; k++) {
    if (!(points[k - 1].d < NEED || points[k].d < NEED)) continue;
    if (found.at(-1)?.[1] === k - 1) found.at(-1)[1] = k;        // 前の区間の続き
    else found.push([k - 1, k]);
  }
  return found;
}

// ---- 断面を3Dに描く：海底に沿う管と、水面から海底までの幕 ----
let line = [], runs = [];                          // 断面の点の並びと、浅い区間
const cut = new THREE.Group(), ends = [addTag('dark', 'A'), addTag('dark', 'B')];
const curtain = new THREE.MeshBasicMaterial({
  color: 0xd8f1fa, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false,
});
model.add(cut);
function tube(points, radius, material) {
  const path = new THREE.CatmullRomCurve3(points);           // 点をなめらかにつなぐ曲線
  mark(new THREE.TubeGeometry(path, points.length * 2, radius, 8), material, cut, false);
}
function drawCut() {
  for (const { geometry } of cut.children) geometry.dispose();
  cut.clear();
  const bed = line.map(({ at }) => at), surface = bed.map((p) => p.clone().setY(0));
  const wall = buildWall(bed.map((p) => [p.x, 0, p.z, p.y]), curtain);
  wall.castShadow = false;
  cut.add(wall);
  tube(bed, 0.04, white);
  tube(surface, 0.014, white);
  for (const [from, to] of runs) tube(bed.slice(from, to + 1), 0.065, orange);
  [0, bed.length - 1].forEach((k, i) => {
    tube([bed[k], surface[k]], 0.024, white);
    ends[i].at.copy(surface[k]).setY(0.08);
  });
}

// ---- 断面図（SVG）：横がAからの距離、縦が水深（下ほど深い） ----
const dot = mark(new THREE.SphereGeometry(0.1, 24, 16), ink, scene);   // 図で選んだ地点
const every = (step, end) =>
  Array.from({ length: Math.floor(end / step) }, (_, k) => (k + 1) * step);
function drawChart() {
  const w = Math.min(430, window.innerWidth - 16) - 66, h = 104;       // 目盛りを除いた大きさ
  const last = line.length - 1, meters = line[last].m, now = line[slider.value];
  const deepest = Math.ceil(Math.max(NEED + 1, ...line.map(({ d }) => d || 0)) / 5) * 5;
  const x = (m) => m / meters * w, y = (d) => (d || 0) / deepest * h;  // 陸は、水面の高さに描く
  const bed = (from, to) =>
    `M${line.slice(from, to + 1).map(({ m, d }) => [x(m), y(d)]).join('L')}`;
  const ground = ([from, to]) => `${bed(from, to)}V${h}H${x(line[from].m)}Z`;
  const text = (px, py, label, anchor = 'middle') =>
    `<text x="${px}" y="${py}" text-anchor="${anchor}">${label}</text>`;
  const step = [20, 50, 100, 200, 500].find((s) => meters / s <= 6);
  const labels = [
    ...[0, ...every(deepest > 15 ? 10 : 5, deepest)]
      .map((d) => text(-6, y(d) + 4, `${d}m`, 'end')),
    ...every(step, meters * 0.92).map((m) => text(x(m), h + 17, `${m}m`)),
    text(0, h + 17, 'A'), text(w, h + 17, 'B'),
    text(w - 4, y(NEED) - 5, `必要な水深${NEED}m`, 'end'),
    runs.length ? text(6, h - 7, `斜線：${NEED}mより浅い`, 'start') : '',
  ];
  chart.setAttribute('width', w + 46);
  chart.setAttribute('height', h + 26);
  chart.innerHTML = `
    <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse"
      patternTransform="rotate(45)"><path d="M0 0V7" stroke="#c2410c" stroke-width="3"/>
    </pattern>
    <g transform="translate(36 6)">
      <rect width="${w}" height="${h}" fill="#cfe7f1"/>
      <path d="${ground([0, last])}" fill="#c4b49b"/>
      <path d="${runs.map(ground).join('')}" fill="url(#hatch)"/>
      <path d="${bed(0, last)}" fill="none" stroke="#5a4a36" stroke-width="2"/>
      <path d="M0 ${y(NEED)}H${w}" stroke="#c2410c" stroke-width="1.5"
        stroke-dasharray="6 4"/>
      ${labels.join('')}
      <path d="M${x(now.m)} 0V${y(now.d)}" stroke="#16242c"/>
      <circle cx="${x(now.m)}" cy="${y(now.d)}" r="5" fill="#16242c" stroke="#fff"
        stroke-width="2"/>
    </g>`;
  const here = `Aから${Math.round(now.m)}m：${depthText(now.d)}`;
  caption.innerHTML = `<b>断面A→B ${Math.round(meters)}m</b>　${here}`;
  slider.setAttribute('aria-valuetext', here);
  dot.position.set(now.at.x, now.at.y * model.scale.y, now.at.z);
  renderer.shadowMap.needsUpdate = true;
}
slider.addEventListener('input', drawChart);
window.addEventListener('resize', () => stretch(model.scale.y));   // 枠の大きさに、模型と図を合わせ直す

// ---- 操作：クリックで水深を読む。断面を取るときは、2回のクリックで両端を決める ----
const params = { section: false, exag: EXAG };
let start = null, downAt = null;                   // 断面の始点と、ボタンを押した位置
function chooseEnd(cell) {
  // 1回目は始点。2回目が始点に近すぎるとき（ダブルクリックなど）は、始点を置き直す
  const isStart = !start || Math.hypot(cell.ix - start.ix, cell.iz - start.iz) < 5;
  figure.hidden = ends[1].el.hidden = isStart;
  cut.visible = dot.visible = !isStart;
  renderer.shadowMap.needsUpdate = true;
  if (isStart) {
    const d = depth[cell.iz * N + cell.ix];
    start = cell;
    ends[0].at.set(across(cell.ix), 0.08, across(cell.iz));
    readout.textContent = `始点A：${depthText(d)}。続けて、終点Bを選ぶ`;
    return;
  }
  line = readLine(start, cell);
  runs = shallowRuns(line);
  start = null;
  const depths = line.map(({ d }) => d || Infinity);             // 陸は、比べる相手から外す
  slider.max = line.length - 1;
  slider.value = depths.indexOf(Math.min(...depths));            // 最初は、最も浅い所を指す
  drawCut();
  drawChart();
  readout.textContent = `断面を表示。最も浅い所は${depthText(line[slider.value].d)}`;
}
// 始点だけ選んでやめたとき：前の断面と、旗の水深の表示に戻す
function cancelCut() {
  start = null;
  figure.hidden = ends[1].el.hidden = false;
  cut.visible = dot.visible = true;
  drawCut();
  readSpot(spot);
}
canvas.addEventListener('pointerdown', (e) => {
  downAt = e.button === 0 && e.isPrimary ? [e.clientX, e.clientY] : null;
});
canvas.addEventListener('pointerup', (e) => {
  // 押した所から動いて離したときは、クリックではなくドラッグ（視点の回転）
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
  const cell = pickCell(e);
  if (cell) (params.section || e.shiftKey || start ? chooseEnd : readSpot)(cell);
});
// キーボード：Shift+矢印で旗を東西南北へ動かし、Enterで、旗の所を断面の端にする
const MOVES = {
  ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5],
};
const inside = (i) => Math.min(N - 1, Math.max(0, i));
canvas.addEventListener('keydown', (e) => {
  const move = e.shiftKey && MOVES[e.key];
  if (move) readSpot({ ix: inside(spot.ix + move[0]), iz: inside(spot.iz + move[1]) });
  else if (e.key === 'Enter') chooseEnd(spot);
  else return;
  e.preventDefault();
  e.stopImmediatePropagation();                    // 視点を回す処理へは渡さない
}, true);
canvas.setAttribute('aria-label', '港の海底の模型。Shift+矢印キーで旗を動かして水深を読み、'
  + 'Enterキーで断面の両端を決める。矢印キーだけなら視点を回す');

// ---- 最初の表示：方位と長さの目安、断面と地点の例 ----
const print = (geo, x, z) => mark(geo.translate(x, 0.06, z), gray, model);
print(new THREE.ConeGeometry(0.17, 0.75, 4).scale(1, 1, 0.1).rotateX(-Math.PI / 2), 4.3, 4.2);
print(new THREE.BoxGeometry(2, 0.02, 0.05), 2.6, 4.75);
addTag('bare', '北', new THREE.Vector3(4.3, 0.1, 3.75));
addTag('bare', '200m', new THREE.Vector3(2.7, 0.05, 4.3));
chooseEnd({ ix: 110, iz: 219 });
chooseEnd({ ix: 204, iz: 51 });
readSpot({ ix: 140, iz: 77 });
function stretch(rate) {
  const w = window.innerWidth, h = window.innerHeight, narrow = w < 600;
  model.scale.y = rate;
  setFloor(BASE_Y * rate);
  camera.clearViewOffset();
  fitView(SIZE, 0.35, BASE_Y * rate);
  // 断面図が覆う分だけ、映る範囲をずらして、残りの場所の中央に模型を置く
  camera.setViewOffset(w, h, narrow ? 0 : 70, narrow ? 68 : 12, w, h);
  drawChart();
}
Object.assign(view, { theta: 1, phi: 0.86 });
stretch(1);
let choosing = false;                              // 「断面を取る」が、直前までオンだったか
listen(params, ({ section, exag }) => {
  if (choosing && !section && start) cancelCut();
  choosing = section;
  guide.textContent = section ? '2回のクリックで、断面の両端を決める'
    : 'クリック：水深を読む　Shift+クリック2回：断面';
  if (model.scale.y !== exag / EXAG) stretch(exag / EXAG);
});

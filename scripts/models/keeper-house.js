// 灯台守の家の模型。lighthouse/maps.jsとkit.jsの後につないで動かし、GLBに書き出す（scripts/build-models.mjs）。
// 灯台と並べて置けるように、同じ大きさの決まり（扉の高さが0.5）と、同じ素材で作る。
const { Shape, Group, ExtrudeGeometry, TubeGeometry } = THREE;
let seed = 7;
const chance = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const house = new Group();
house.name = 'KeeperHouse';
const group = (parent, name, x = 0, y = 0, z = 0) => {
  const g = new Group();
  g.name = name;
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};
const add = (parent, name, shape, material, x = 0, y = 0, z = 0) => {
  const part = put(parent, shape, material, x, y, z);
  part.name = name;
  return part;
};

// ---- 形を作る道具 ----
// 模様を貼る位置を、面の向きごとに、実際の長さで決める（1枚の画像がsize四方を覆う）
// 画像の縦の向きをalongの軸に合わせる。木なら、木目がその向きに流れる
function wrap(shape, size, along = 'y') {
  const { position: p, normal: n } = shape.attributes, uv = new Float32Array(p.count * 2);
  const axes = ['x', 'y', 'z'], at = (attribute, i) => [attribute.getX(i), attribute.getY(i), attribute.getZ(i)];
  for (let i = 0; i < p.count; i++) {
    const facing = at(n, i).map(Math.abs), face = facing.indexOf(Math.max(...facing));   // 面がいちばん向いている軸
    const [a, b] = axes.filter((_, k) => k !== face);
    const [across, down] = a === along ? [b, a] : [a, b];
    uv[i * 2] = at(p, i)[axes.indexOf(across)] / size;
    uv[i * 2 + 1] = at(p, i)[axes.indexOf(down)] / size;
  }
  shape.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return shape;
}
const block = (w, h, d, round = 0.008, size = 0.9, along) => wrap(new RoundedBoxGeometry(w, h, d, 1, round), size, along);
const rounded = (w, h, r) => {
  const s = new Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y);
  return s.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
};
// 同じ素材の細かい部品を1つの形にまとめる。描く命令の回数が、部品の数ではなく素材の数で決まるようになる
const join = (shapes) => mergeGeometries(shapes.map((s) => {
  const flat = s.index ? s.toNonIndexed() : s;
  for (const key of Object.keys(flat.attributes)) if (!['position', 'normal', 'uv'].includes(key)) flat.deleteAttribute(key);
  return flat;
}));

// ---- 素材：灯台の素材に、足りない色を足す ----
const colors = {
  shutter: new MeshPhysicalMaterial({ color: 0x2f6468, roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.3 }),
  tile: new MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.7, clearcoat: 0.12, clearcoatRoughness: 0.5 }),
  slab: new MeshStandardMaterial({ color: 0xaaa497, roughness: 0.85 }),
  lead: new MeshStandardMaterial({ color: 0x5b6266, roughness: 0.55, metalness: 0.6 }),
  clay: new MeshStandardMaterial({ color: 0x9a4a33, roughness: 0.75 }),
  board: new MeshStandardMaterial({ color: 0x5a2219, roughness: 0.9 }),
  leaf: new MeshStandardMaterial({ color: 0x4f6b3a, roughness: 0.8 }),
  bloom: new MeshStandardMaterial({ color: 0xc8402e, roughness: 0.6 }),
  rope: new MeshStandardMaterial({ color: 0x9c8257, roughness: 0.95 }),
};
for (const [name, material] of Object.entries({ ...paint, ...colors })) material.name = name;

// ---- 台と土台 ----
const stand = new ExtrudeGeometry(rounded(3.3, 2.7, 0.3), { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 4, curveSegments: 16 });
stand.rotateX(-Math.PI / 2);
add(house, 'Board', wrap(stand, 1.7, 'x'), paint.wood, 0, 0.03, 0);
add(house, 'Foundation', block(2.36, 0.2, 1.76, 0.03, 0.9), paint.stone, 0, 0.24, 0);

// ---- 壁：三角の妻面まで1つの形で押し出す ----
const W = 2.1, D = 1.5, BASE = 0.33, EAVE = 0.86, RIDGE = 1.62;   // 横幅・奥行き・床の高さ・軒の高さ・棟の高さ
const gable = new Shape();
gable.moveTo(-D / 2, 0).lineTo(D / 2, 0).lineTo(D / 2, EAVE).lineTo(0, RIDGE).lineTo(-D / 2, EAVE).lineTo(-D / 2, 0);
const walls = new ExtrudeGeometry(gable, { depth: W - 0.03, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelOffset: -0.012, bevelSegments: 3 });
walls.translate(0, 0, -(W - 0.03) / 2).rotateY(Math.PI / 2);
add(house, 'Walls', wrap(walls, 0.9), paint.white, 0, BASE, 0);

// ---- 屋根：野地板の上に、丸みのある瓦を1枚ずつ重ねる ----
const roof = group(house, 'Roof', 0, BASE, 0);
const pitch = Math.atan2(RIDGE - EAVE, D / 2), OVER = 0.17;       // 屋根の傾きと、軒の出
const slope = Math.hypot(RIDGE - EAVE, D / 2) + OVER;
const LONG = W + 0.3;                                             // 屋根の横幅
const plates = [];
for (const side of [1, -1]) {
  const plate = new THREE.BoxGeometry(LONG, 0.045, slope);
  plate.translate(0, 0.022, slope / 2).rotateX(pitch).translate(0, RIDGE, 0);
  if (side < 0) plate.rotateY(Math.PI);
  plates.push(plate);
}
add(roof, 'Boards', join(plates), colors.board);
function tile(r, length, color) {                                 // 半分の筒。手前の端に厚みを付ける
  const seg = 8, thick = 0.02, p = [], n = [], c = [], index = [];
  const point = (a, radius, z, normal, shade = 1) => {
    p.push(Math.sin(a) * radius, Math.cos(a) * radius, z);
    n.push(...normal);
    c.push(color.r * shade, color.g * shade, color.b * shade);
  };
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg - 0.5) * Math.PI * 0.96, out = [Math.sin(a), Math.cos(a), 0];
    point(a, r * 0.92, 0, out, 0.45);                             // 上の瓦の下に入る側は暗い
    point(a, r, length, out);
    point(a, r, length, [0, 0, 1]);
    point(a, r - thick, length, [0, 0, 1], 0.6);
    if (i === seg) break;
    const k = i * 4;
    index.push(k, k + 1, k + 5, k, k + 5, k + 4, k + 2, k + 3, k + 7, k + 2, k + 7, k + 6);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  shape.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  shape.setIndex(index);
  return shape;
}
const tone = () => new THREE.Color(0xa23a26).lerp(new THREE.Color(0x6e2a22), chance() * 0.7).multiplyScalar(0.8 + chance() * 0.35);   // 1枚ずつ、焼け具合を変える
const COLUMNS = 17, ROWS = 9, tiles = [];
const wide = LONG / COLUMNS, deep = slope / ROWS;
for (const side of [0, Math.PI]) {
  for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLUMNS; col++) {
    const one = tile(wide * 0.53, deep * 1.28, tone());
    one.rotateX(0.09 + (chance() - 0.5) * 0.04).rotateZ((chance() - 0.5) * 0.06);
    one.translate((col + 0.5) * wide - LONG / 2, 0.042, slope - (row + 1) * deep + 0.012 + chance() * 0.01);
    one.rotateX(pitch).translate(0, RIDGE, 0).rotateY(side);
    tiles.push(one);
  }
}
for (let i = 0; i < 11; i++) {                                    // 棟の瓦
  const one = tile(0.085, LONG / 11 * 1.14, tone());
  one.rotateX(0.04).rotateY(Math.PI / 2).translate(-LONG / 2 + i * LONG / 11 - 0.01, RIDGE + 0.05, 0);
  tiles.push(one);
}
add(roof, 'Tiles', mergeGeometries(tiles), colors.tile);
add(roof, 'Mortar', block(LONG - 0.02, 0.15, 0.15, 0.02), colors.slab, 0, RIDGE + 0.02, 0);   // 棟の瓦の下を埋める、しっくい
const verge = [];                                                 // 妻側の端を隠す、白い板
for (const x of [-1, 1]) for (const side of [0, Math.PI]) {
  const plank = new RoundedBoxGeometry(0.03, 0.13, slope + 0.02, 1, 0.008);
  plank.translate(0, 0.02, slope / 2).rotateX(pitch).translate(0, RIDGE, 0).rotateY(side).translate(x * (LONG / 2 + 0.012), 0, 0);
  verge.push(plank);
}
add(roof, 'Verge', wrap(join(verge), 0.9), paint.white);
const gutter = [];                                                // 軒先の雨どい
for (const z of [-1, 1]) {
  const y = RIDGE - Math.sin(pitch) * slope - 0.02, at = Math.cos(pitch) * slope + 0.012;
  gutter.push(new THREE.CylinderGeometry(0.026, 0.026, LONG, 16).rotateZ(Math.PI / 2).translate(0, y, z * at));
}
add(roof, 'Gutter', join(gutter), paint.iron);

// ---- 煙突 ----
const chimney = group(house, 'Chimney', 0.62, BASE + RIDGE - 0.1, -0.24);
add(chimney, 'Stack', block(0.34, 0.86, 0.3, 0.016, 0.7), paint.stone, 0, 0, 0);
add(chimney, 'Cap', block(0.42, 0.06, 0.38, 0.014, 0.7), paint.stone, 0, 0.45, 0);
const skirt = new RoundedBoxGeometry(0.44, 0.03, 0.4, 1, 0.01).rotateX(-pitch);   // 雨の入らないように、根元を鉛の板で巻く
add(chimney, 'Flashing', skirt, colors.lead, 0, 0.1 - 0.24 * Math.tan(pitch) + 0.175, 0);
for (const x of [-0.075, 0.075]) add(chimney, 'Pot', drum(0.042, 0.054, 0.15, 0.008), colors.clay, x, 0.55, 0);

// ---- 扉と窓 ----
const FRONT = D / 2;
const door = group(house, 'Door', -0.42, BASE, FRONT);
add(door, 'Step', block(0.62, 0.09, 0.3, 0.016, 0.8), paint.stone, 0, -0.045, 0.16);
add(door, 'Frame', join([box(0.4, 0.52, 0.06).translate(0, 0.26, 0), arch(0.2, 0.06).translate(0, 0.52, 0)]), paint.white, 0, 0, 0);
const planks = [];
for (let i = 0; i < 4; i++) {                                     // 細い板を4枚並べる。上の端は、扉の丸みに合わせる
  const left = -0.15 + i * 0.075, s = new Shape(), at = (x) => 0.52 + Math.sqrt(Math.max(0, 0.15 ** 2 - x * x));
  s.moveTo(left + 0.004, 0.015).lineTo(left + 0.071, 0.015);
  for (let k = 6; k >= 0; k--) { const x = left + 0.004 + k / 6 * 0.067; s.lineTo(x, at(x)); }
  planks.push(new ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.003, bevelSegments: 2 }));
}
add(door, 'Planks', wrap(join(planks), 0.5), paint.wood, 0, 0, -0.006);
const strap = [0.14, 0.44].map((y) => new RoundedBoxGeometry(0.2, 0.022, 0.012, 2, 0.004).translate(-0.045, y, 0.052));
add(door, 'Hinges', join(strap), paint.iron);
add(door, 'Knob', new THREE.SphereGeometry(0.017, 24, 16), paint.brass, 0.1, 0.27, 0.066);

function windowAt(parent, name, x, y, z, turn, w, h, shutters) {
  const g = group(parent, name, x, y, z);
  g.rotation.y = turn;
  add(g, 'Glass', box(w, h, 0.03), paint.pane, 0, 0, 0);
  const bars = [
    box(w + 0.07, 0.036, 0.05).translate(0, h / 2, 0), box(w + 0.07, 0.036, 0.05).translate(0, -h / 2, 0),
    box(0.036, h, 0.05).translate(-w / 2, 0, 0), box(0.036, h, 0.05).translate(w / 2, 0, 0),
    box(0.014, h, 0.04).translate(0, 0, 0), box(w, 0.014, 0.04).translate(0, h * 0.12, 0),
  ];
  add(g, 'Bars', join(bars), paint.white);
  add(g, 'Sill', new RoundedBoxGeometry(w + 0.14, 0.035, 0.1, 1, 0.008), colors.slab, 0, -h / 2 - 0.035, 0.03);
  if (!shutters) return g;
  const slats = [];
  for (const side of [-1, 1]) {
    const cx = side * (w / 2 + 0.03 + w / 4), leaf = w / 2 - 0.004;
    slats.push(box(leaf, h + 0.03, 0.014).translate(cx, 0, 0.012));
    for (const e of [-1, 1]) slats.push(box(0.018, h + 0.03, 0.026).translate(cx + e * (leaf / 2 - 0.009), 0, 0.02));
    for (const e of [-1, 0, 1]) slats.push(box(leaf, 0.022, 0.026).translate(cx, e * (h / 2 + 0.004), 0.02));
    for (let k = 0; k < 9; k++) {
      if (k === 4) continue;
      slats.push(box(leaf - 0.03, 0.016, 0.008).rotateX(-0.6).translate(cx, (k - 4) * h / 9.4, 0.026));
    }
  }
  add(g, 'Shutters', join(slats), colors.shutter);
  return g;
}
const front = windowAt(house, 'WindowFront', 0.5, BASE + 0.5, FRONT, 0, 0.3, 0.38, true);
windowAt(house, 'WindowLeft', -W / 2, BASE + 0.5, 0, -Math.PI / 2, 0.3, 0.38, true);
windowAt(house, 'WindowRight', W / 2, BASE + 0.5, 0.28, Math.PI / 2, 0.26, 0.34, false);
windowAt(house, 'WindowRightBack', W / 2, BASE + 0.5, -0.3, Math.PI / 2, 0.26, 0.34, false);
windowAt(house, 'WindowBack', -0.4, BASE + 0.5, -FRONT, Math.PI, 0.3, 0.38, true);
windowAt(house, 'WindowBack2', 0.45, BASE + 0.5, -FRONT, Math.PI, 0.3, 0.38, true);
for (const x of [-1, 1]) {                                        // 屋根裏の丸い窓
  const g = group(house, 'Attic', x * (W / 2 + 0.002), BASE + 1.13, 0);
  g.rotation.y = x * Math.PI / 2;
  add(g, 'Glass', new THREE.CylinderGeometry(0.1, 0.1, 0.03, 40).rotateX(Math.PI / 2), paint.pane);
  add(g, 'Ring', new THREE.TorusGeometry(0.105, 0.018, 12, 48), paint.white, 0, 0, 0.012);
  add(g, 'Bars', join([box(0.012, 0.2, 0.04), box(0.2, 0.012, 0.04)]), paint.white);
}
// 窓の下の花の箱
const flowers = group(front, 'FlowerBox', 0, -0.27, 0.07);
add(flowers, 'Trough', block(0.36, 0.08, 0.09, 0.008, 0.5, 'x'), paint.wood);
const leaves = [], petals = [];
for (let i = 0; i < 26; i++) {
  const x = (chance() - 0.5) * 0.32, z = (chance() - 0.5) * 0.08, y = 0.05 + chance() * 0.05;
  const s = new THREE.IcosahedronGeometry(0.022 + chance() * 0.014, 1);
  (i % 2 ? leaves : petals).push(s.scale(1, 0.75, 1).translate(x, y + (i % 2 ? 0 : 0.03), z));
}
add(flowers, 'Leaves', join(leaves), colors.leaf);
add(flowers, 'Petals', join(petals), colors.bloom);

// ---- 風見：軸から上だけが回る ----
const mast = group(house, 'Mast', -0.72, BASE + RIDGE + 0.1, 0);
const arms = [new THREE.CylinderGeometry(0.009, 0.013, 0.56, 12).translate(0, 0.24, 0), new THREE.SphereGeometry(0.026, 24, 16).translate(0, 0.27, 0)];
for (let i = 0; i < 4; i++) {
  const a = i * Math.PI / 2;
  arms.push(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 10).rotateZ(Math.PI / 2).translate(0.1, 0.27, 0).rotateY(a));
  arms.push(new THREE.SphereGeometry(0.014, 16, 12).translate(0.2, 0.27, 0).rotateY(a));
}
add(mast, 'Pole', join(arms), paint.iron);
const vane = group(mast, 'Weathervane', 0, 0.5, 0);
const fish = new Shape();                                         // 魚の形の板。頭が風上を向く
fish.moveTo(0.2, 0.02).bezierCurveTo(0.14, 0.09, 0, 0.1, -0.1, 0.028).lineTo(-0.2, 0.085).bezierCurveTo(-0.175, 0.03, -0.175, -0.02, -0.2, -0.07);
fish.lineTo(-0.1, -0.012).bezierCurveTo(0, -0.07, 0.14, -0.05, 0.2, 0.02);
const eye = new THREE.Path();
eye.absarc(0.12, 0.03, 0.011, 0, Math.PI * 2, true);
fish.holes.push(eye);
const plate = new ExtrudeGeometry(fish, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.009, bevelSegments: 3, curveSegments: 16 });
add(vane, 'Fish', plate.translate(0, 0.07, -0.006), paint.brass);
add(vane, 'Pivot', join([new THREE.CylinderGeometry(0.014, 0.014, 0.05, 16), new THREE.CylinderGeometry(0.005, 0.005, 0.1, 10).translate(0, 0.03, 0)]), paint.brass);

// ---- 扉の横のランタン：かぎに掛けた所を軸に揺れる ----
const bracket = group(house, 'Bracket', -0.1, BASE + 0.6, FRONT);
const curl = new THREE.CatmullRomCurve3([[0, -0.1, 0.01], [0, 0.02, 0.05], [0, 0.07, 0.12], [0, 0.05, 0.19], [0, 0.02, 0.2]].map((p) => new Vector3(...p)));
add(bracket, 'Arm', join([new TubeGeometry(curl, 32, 0.008, 10), box(0.03, 0.14, 0.012).translate(0, -0.06, 0.008)]), paint.iron);
const lantern = group(bracket, 'Lantern', 0, 0.02, 0.2);
const cage = [
  new THREE.TorusGeometry(0.014, 0.003, 8, 20).translate(0, -0.012, 0), new THREE.CylinderGeometry(0.012, 0.055, 0.045, 24).translate(0, -0.045, 0),
  new THREE.CylinderGeometry(0.05, 0.05, 0.014, 24).translate(0, -0.182, 0),
];
for (let i = 0; i < 4; i++) cage.push(box(0.006, 0.11, 0.006).translate(0.042, -0.12, 0).rotateY(i * Math.PI / 2 + Math.PI / 4));
add(lantern, 'Cage', join(cage), paint.iron);
add(lantern, 'Glass', new THREE.CylinderGeometry(0.036, 0.036, 0.105, 24, 1, true).translate(0, -0.12, 0), paint.glass);
add(lantern, 'Flame', new THREE.SphereGeometry(0.02, 20, 14).scale(1, 1.5, 1).translate(0, -0.125, 0), paint.lamp);

// ---- 家のまわりの小物 ----
const yard = group(house, 'Yard', 0, 0.14, 0);
const staves = [[0, -0.17], [0.112, -0.17], [0.128, -0.1], [0.137, 0], [0.128, 0.1], [0.112, 0.17], [0.104, 0.17], [0.1, 0.155], [0, 0.155]];
const barrel = group(yard, 'Barrel', 1.33, 0.17, 0.86);
const belly = new THREE.SplineCurve(staves.slice(1, 6).map(([r, y]) => new Vector2(r, y))).getPoints(16);
const cask = new THREE.LatheGeometry([...belly, ...staves.slice(6).map(([r, y]) => new Vector2(r, y))], 36);
for (let i = 0, { uv } = cask.attributes; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, cask.attributes.position.getY(i) / 0.45);
add(barrel, 'Staves', cask, paint.wood);
add(barrel, 'Hoops', join([[-0.13, 0.121], [-0.05, 0.135], [0.05, 0.135], [0.13, 0.121]].map(([y, r]) => new THREE.TorusGeometry(r, 0.006, 6, 32).scale(1, 1, 2.4).rotateX(Math.PI / 2).translate(0, y, 0))), paint.iron);
const crate = group(yard, 'Crate', 1.02, 0.115, 1.02);
crate.rotation.y = 0.35;
const slats = [];
for (const y of [-0.075, 0, 0.075]) for (const [x, z, turn] of [[0, 0.115, 0], [0, -0.115, 0], [0.115, 0, 1], [-0.115, 0, 1]]) {
  slats.push(block(0.24, 0.062, 0.014, 0.004, 0.4, 'x').rotateY(turn * Math.PI / 2).translate(x, y, z));
}
for (const x of [-0.1, 0.1]) for (const z of [-0.1, 0.1]) slats.push(wrap(box(0.022, 0.21, 0.022), 0.4).translate(x, 0, z));
for (const x of [-0.08, 0, 0.08]) slats.push(block(0.07, 0.014, 0.24, 0.004, 0.4, 'z').translate(x, 0.108, 0));
add(crate, 'Slats', join(slats), paint.wood);
const coil = [];
for (let i = 0; i < 4; i++) coil.push(new THREE.TorusGeometry(0.07 + (i % 2) * 0.006, 0.013, 8, 32).rotateX(Math.PI / 2).translate(0, i * 0.023, 0));
add(yard, 'Rope', join(coil), colors.rope, 0.72, 0.013, 1.09);
const ringAt = group(house, 'Lifebuoy', W / 2 + 0.03, BASE + 0.18, 0);
ringAt.position.set(-0.86, BASE + 0.46, FRONT + 0.03);
const arc = (from, size) => new THREE.TorusGeometry(0.1, 0.026, 14, 20, size).rotateZ(from);
add(ringAt, 'White', join([0, 1, 2, 3].map((i) => arc(i * Math.PI / 2 + 0.3, Math.PI / 2 - 0.6))), paint.white);
add(ringAt, 'Red', join([0, 1, 2, 3].map((i) => arc(i * Math.PI / 2 - 0.3, 0.6))), paint.roof);
const bench = group(yard, 'Bench', -1.36, 0, 0.1);
bench.rotation.y = -Math.PI / 2;
const seat = [-0.055, 0.005, 0.065].map((z) => new RoundedBoxGeometry(0.62, 0.02, 0.05, 2, 0.006).translate(0, 0.19, z));
for (const x of [-0.24, 0.24]) seat.push(new RoundedBoxGeometry(0.035, 0.18, 0.17, 2, 0.008).translate(x, 0.09, 0.005));
add(bench, 'Seat', wrap(join(seat), 0.5, 'x'), paint.wood);

// ---- 動き：風見の首ふりと、ランタンの揺れ ----
const turning = (name, node, axis, seconds, angle, steps = 48) => {
  const times = [], values = [], q = new THREE.Quaternion();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps * seconds;
    times.push(t);
    q.setFromAxisAngle(axis, angle(t / seconds * Math.PI * 2)).toArray(values, values.length);
  }
  return new THREE.AnimationClip(name, seconds, [new THREE.QuaternionKeyframeTrack(`${node.name}.quaternion`, times, values)]);
};
const clips = [
  // 向きが、ゆっくり行ったり来たりする。くり返しのつなぎ目で跳ねないように、1周で元の値へ戻る波だけを足す
  turning('Weathervane', vane, new Vector3(0, 1, 0), 12, (a) => 0.5 + 0.55 * Math.sin(a) + 0.22 * Math.sin(2 * a + 1) + 0.09 * Math.sin(5 * a)),
  turning('Lantern', lantern, new Vector3(0, 0, 1), 6, (a) => 0.13 * Math.sin(3 * a) * (0.75 + 0.25 * Math.sin(a))),
];
globalThis.built = { model: house, clips };

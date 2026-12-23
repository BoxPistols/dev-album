// ---- 陸と港の施設：計測データではない、模型の飾り。どこが岸かが分かるように置く ----
const LAND_Y = 0.3;                                        // 岸壁の上の高さ
const place = (x, z, y = 0) => new THREE.Vector3((x - 0.5) * SIZE, y, (z - 0.5) * SIZE);   // 0〜1の位置から、3Dの位置へ
const land = new THREE.Group();
land.scale.set(1.0008, 1, 1.0008);                         // 地形や水の端と、ぴったり同じ面に重ねない
scene.add(land);
// 開き直しても同じ町になるよう、種を固定した乱数を使う
let landSeed = 11;
const rand = () => (landSeed = (landSeed * 16807) % 2147483647) / 2147483647;
const between = (a, b) => a + (b - a) * rand();
const pick = (list) => list[Math.floor(rand() * list.length)];

// 同じ形をたくさん置く。1つずつ物を作ると描画の命令が増えるので、InstancedMeshで1回にまとめる
function many(geo, material, list) {
  const mesh = new THREE.InstancedMesh(geo, material, list.length);
  const o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach(({ p, turn = 0, size = [1, 1, 1], tilt = 0, color = '#ffffff' }, i) => {
    o.position.copy(p);
    o.rotation.set(tilt, turn, 0, 'YXZ');
    o.scale.set(...size);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(i, c.set(color));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  land.add(mesh);
  return mesh;
}
// 点と三角形の番号から、形を1つ作る
function shapeOf(pos, index, color) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (color) geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}
// いくつかの形を、1つの形にまとめる
function joined(list) {
  const pos = [], normal = [];
  for (const one of list) {
    const flat = one.index ? one.toNonIndexed() : one;
    pos.push(...flat.attributes.position.array);
    normal.push(...flat.attributes.normal.array);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  return geo;
}
// 水の屈折は「先に描いた不透明な物の画像」をずらして作る。
// 水の上に出ている物がその画像に入ると、水面に二重に写る。
// そこで、水の上の物には透明な物の印（transparent）を付け、水より後に描く。水の中の物には付けない
const above = (options) =>
  new THREE.MeshStandardMaterial({ roughness: 0.85, transparent: true, ...options });

// ---- 地面：岸の線から南の端までを、格子で埋める ----
// 岸の線。港の入り江では、線が奥（南）へ下がる
const coast = [];
for (let i = 0; i <= 200; i++) {
  const x = i / 200;
  if (i === 68) coast.push([0.34, shoreAt(0.34)], [0.34, 0.88]);
  else if (i === 104) coast.push([0.52, 0.88], [0.52, shoreAt(0.52)]);
  else coast.push([x, x > 0.34 && x < 0.52 ? 0.88 : shoreAt(x)]);
}
const near01 = (v) => Math.min(1, Math.max(0, v));
const hill = (z) => near01((z - 0.91) / 0.09);             // 南の端へ向かって丘になる
const groundAt = (x, z) => LAND_Y + hill(z) ** 1.6 * (0.3 + 0.7 * fbm(x * 7 + 3, z * 7));
{
  const ROWS = 40, pos = [], col = [], index = [], c = new THREE.Color();
  const stone = new THREE.Color('#b4b0a6'), grass = new THREE.Color('#5f7f49'), field = new THREE.Color('#98a06a');
  coast.forEach(([x, edge], i) => {
    const port = Math.exp(-(((x - 0.43) / 0.14) ** 4));    // 港の近くは舗装
    for (let r = 0; r <= ROWS; r++) {
      const z = edge + (1 - edge) * r / ROWS;
      const green = near01((z - edge - 0.055) * 30) * near01(1 - port + hill(z) * 3) * (0.55 + 0.45 * smooth(x * 26, z * 26));
      pos.push(...place(x, z, groundAt(x, z)));
      c.copy(grass).lerp(field, smooth(x * 34 + 5, z * 50)).lerp(stone, 1 - green);
      col.push(c.r, c.g, c.b);
      if (i && r) {
        const a = i * (ROWS + 1) + r;
        index.push(a - ROWS - 2, a - ROWS - 1, a - 1, a - 1, a - ROWS - 1, a);
      }
    }
  });
  const ground = new THREE.Mesh(shapeOf(pos, index, col), above({ vertexColors: true, roughness: 0.95 }));
  ground.castShadow = ground.receiveShadow = true;
  land.add(ground);

  // 岸壁は、水の上と水の中に分けて立てる。模型の端は、切り口の色で閉じる
  const concrete = { color: 0x9a968c, roughness: 0.95, side: THREE.DoubleSide };
  const line = (list, bottom) => list.map(([x, z]) => [(x - 0.5) * SIZE, groundAt(x, z), (z - 0.5) * SIZE, bottom]);
  const steps = Array.from({ length: 41 }, (_, k) => k / 40), west = shoreAt(0), east = shoreAt(1);
  land.add(buildWall(line(coast, 0), above(concrete)));
  land.add(buildWall(coast.map(([x, z]) => [(x - 0.5) * SIZE, 0, (z - 0.5) * SIZE, -0.8]), new THREE.MeshStandardMaterial(concrete)));
  land.add(buildWall(line(steps.map((k) => [0, west + (1 - west) * k]), -0.05), layers));
  land.add(buildWall(line(coast.map(([x]) => [x, 1]), -0.05), layers));
  land.add(buildWall(line(steps.map((k) => [1, 1 + (east - 1) * k]), -0.05), layers));
}

// ---- 防波堤：曲がり角をつないだ線に沿って、コンクリートの箱を並べ、外側に消波ブロックを積む ----
const blocks = [], piers = [];
const pierLines = [
  [[0.305, 0.83], [0.3, 0.71], [0.325, 0.665], [0.388, 0.638]],
  [[0.575, 0.79], [0.58, 0.715], [0.55, 0.675], [0.478, 0.65]],
];
pierLines.forEach((line, side) => line.slice(1).forEach(([x1, z1], i) => {
  const [x0, z0] = line[i], a = place(x0, z0), b = place(x1, z1), run = a.distanceTo(b), turn = Math.atan2(b.x - a.x, b.z - a.z);
  piers.push({ p: a, turn, size: [0.17, 1, run + 0.06], color: '#c3bfb5' });                 // 箱は原点から+zへ伸びる
  const out = new THREE.Vector3(Math.cos(turn), 0, -Math.sin(turn)).multiplyScalar(side ? -1 : 1);
  for (let d = 0; d < run; d += 0.042) for (let k = 0; k < 3; k++) {
    const p = a.clone().lerp(b, d / run).addScaledVector(out, 0.11 + k * 0.055 + rand() * 0.02);
    p.y = 0.1 - k * 0.09 + rand() * 0.03;
    blocks.push({ p, turn: rand() * 6.3, tilt: rand() * 6.3, size: [0.045, 0.045, 0.045], color: pick(['#a9a59b', '#98958c', '#b5b1a7']) });
  }
}));
const caisson = (high, y) => new THREE.BoxGeometry(1, high, 1).translate(0, y, 0.5);
many(caisson(0.22, 0.11), above({}), piers);
const foot = caisson(0.9, -0.45);
foot.setIndex([...foot.index.array].filter((_, i) => i < 12 || i >= 18));                  // 水面と重なる上の面を外す
many(foot, new THREE.MeshStandardMaterial({ roughness: 0.95 }), piers);
// 消波ブロック：中心から4方向に伸びる、先の細い足
const legs = [[0, 1, 0], [0.94, -0.33, 0], [-0.47, -0.33, 0.82], [-0.47, -0.33, -0.82]].map((d) => {
  const toward = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize());
  return new THREE.CylinderGeometry(0.2, 0.34, 1, 7, 1).translate(0, 0.5, 0).applyQuaternion(toward);
});
many(joined(legs), new THREE.MeshStandardMaterial({ roughness: 0.95 }), blocks);

// ---- 建物：壁の箱に、切妻の屋根（三角の柱）を載せる。1つの形を、大きさと色を変えて何度も使う ----
const triangle = new THREE.Shape([[-0.56, 0], [0.56, 0], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)));
const gable = new THREE.ExtrudeGeometry(triangle, { depth: 1.08, bevelEnabled: false }).translate(0, 0, -0.54);
const cube = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const walls = [], roofs = [];
function building(x, z, turn, [wide, high, long], wallColor, roofColor, pitch = 0.5) {
  const p = place(x, z, groundAt(x, z) - 0.01);
  walls.push({ p, turn, size: [wide, high, long], color: wallColor });
  roofs.push({ p: p.clone().setY(p.y + high), turn, size: [wide, wide * pitch, long], color: roofColor });
}
building(0.43, 0.901, Math.PI / 2, [0.24, 0.15, 1.3], '#e6e3da', '#6f8896', 0.35);           // 荷さばき所
for (const [x, z] of [[0.305, 0.866], [0.305, 0.896], [0.552, 0.858], [0.552, 0.888]]) {     // 倉庫
  building(x, z, Math.PI / 2, [0.2, 0.17, 0.42], pick(['#d9d6cc', '#c9d2d6']), pick(['#7c5348', '#5d7280', '#8a8f91']), 0.4);
}
for (let i = 0; i < 260; i++) {                                                              // 町の家
  const x = between(0.015, 0.985), z = between(x > 0.32 && x < 0.54 ? 0.925 : shoreAt(x) + 0.05, 0.985);
  if (hill(z) > 0.8 && rand() < 0.6) continue;
  const turn = Math.cos(x * 6.5) * -0.3 + (rand() < 0.5 ? 0 : Math.PI / 2), size = [between(0.07, 0.1), between(0.05, 0.085), between(0.08, 0.13)];
  building(x, z, turn, size, pick(['#efece4', '#e4ddcf', '#d8d5cd', '#cfd6d8']), pick(['#4c5a66', '#6b7076', '#7d4a3d', '#54625a', '#3f4850']));
}
many(cube, above({}), walls);
many(gable, above({ roughness: 0.7 }), roofs);

// 木：丘に多く、町にも少し
const trees = [];
for (let i = 0; i < 900; i++) {
  const x = between(0.01, 0.99), z = between(shoreAt(x) + 0.05, 0.995);
  if (rand() > hill(z) + 0.06 || (x > 0.32 && x < 0.54 && z < 0.93)) continue;
  const s = between(0.035, 0.07), color = pick(['#3f5d38', '#4d6b3f', '#5a7746', '#38543a']);
  trees.push({ p: place(x, z, groundAt(x, z) + s * 0.6), turn: rand() * 6, size: [s, s * between(0.9, 1.4), s], color });
}
many(new THREE.IcosahedronGeometry(1, 1), above({ roughness: 1 }), trees);

// 道：岸に沿って走る。入り江では内側を回り込む
{
  const way = new THREE.CatmullRomCurve3(Array.from({ length: 41 }, (_, k) => {
    const x = k / 40, inner = Math.exp(-(((x - 0.43) / 0.12) ** 6));
    return place(x, (shoreAt(x) + 0.036) * (1 - inner) + 0.919 * inner);
  })), pos = [], index = [];
  for (let i = 0; i <= 200; i++) {
    const p = way.getPoint(i / 200), t = way.getTangent(i / 200), side = new THREE.Vector3(-t.z, 0, t.x).setLength(0.035);
    for (const at of [p.clone().sub(side), p.clone().add(side)]) {     // 道の両端を、地面の高さに合わせる
      pos.push(at.x, groundAt(at.x / SIZE + 0.5, at.z / SIZE + 0.5) + 0.008, at.z);
    }
    if (i) index.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  }
  const paint = above({ color: 0x5c5f61, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
  const road = new THREE.Mesh(shapeOf(pos, index), paint);
  road.receiveShadow = true;
  land.add(road);
}

// 灯台：港の入口の両側。片方が白、もう片方が赤
for (const [x, z, color] of [[0.385, 0.6395, 0xf2f1ec], [0.4815, 0.651, 0xc0392b]]) {
  const paint = above({ color, roughness: 0.5 }), glass = above({ color: 0x2b3338, roughness: 0.2 });
  for (const [geo, material] of [
    [new THREE.CylinderGeometry(0.028, 0.045, 0.3, 20).translate(0, 0.15, 0), paint],
    [new THREE.CylinderGeometry(0.024, 0.024, 0.05, 12).translate(0, 0.325, 0), glass],
    [new THREE.ConeGeometry(0.034, 0.035, 20).translate(0, 0.365, 0), paint],
  ]) {
    const part = new THREE.Mesh(geo, material);
    part.position.copy(place(x, z, 0.22));
    part.castShadow = true;
    land.add(part);
  }
}

// ---- 漁船：船体は、前へ細くなる断面をつないで作る。原点が水面の中央で、船首は+z ----
function hullShape(half, long, high) {
  const RINGS = 14, pos = [], index = [], ring = [];
  for (let r = 0; r <= RINGS; r++) {
    const t = r / RINGS, z = (t - 0.5) * long, top = high * (0.62 + 0.55 * t * t), keel = -high * 0.45 * (1 - t ** 4);
    const narrow = Math.max(0, (t - 0.42) / 0.58) ** 2.2;                                    // 前の6割で細くする
    const taper = Math.max(0, 1 - narrow) ** 0.8;
    const w = half * taper * (0.86 + 0.14 * Math.min(1, t * 5));
    const section = [[-w, top], [-w * 0.92, 0], [-w * 0.35, keel], [w * 0.35, keel], [w * 0.92, 0], [w, top]];
    ring.push(section.map(([x, y]) => [x, y, z + (y > 0 ? t ** 3 * long * 0.06 : 0)]));      // 船首は前へ傾ける
  }
  const face = (...points) => {
    const n = pos.length / 3;
    points.forEach((p) => pos.push(...p));
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  for (let r = 0; r < RINGS; r++) for (let k = 0; k < 5; k++) face(ring[r][k], ring[r][k + 1], ring[r + 1][k + 1], ring[r + 1][k]);
  for (let k = 0; k < 5; k++) face(ring[0][5], ring[0][k + 1], ring[0][k], ring[0][5]);      // 船尾をふさぐ
  const deck = [], deckIndex = [];
  ring.forEach((section, i) => {
    const y = section[0][1] - high * 0.22;
    deck.push(section[0][0] * 0.95, y, section[0][2], section[5][0] * 0.95, y, section[5][2]);
    if (i) deckIndex.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  });
  return [shapeOf(pos, index), shapeOf(deck, deckIndex)];
}
const [hullGeo, deckGeo] = hullShape(0.032, 0.2, 0.034);
const cabinGeo = joined([
  new THREE.BoxGeometry(0.036, 0.04, 0.05).translate(0, 0.036, -0.03),                       // 操舵室
  new THREE.BoxGeometry(0.044, 0.005, 0.06).translate(0, 0.058, -0.028),                     // 屋根
  new THREE.CylinderGeometry(0.0015, 0.002, 0.09, 6).translate(0, 0.1, -0.045),              // 柱
  new THREE.CylinderGeometry(0.0012, 0.0012, 0.06, 6).rotateX(1.2).translate(0, 0.06, 0.045),
]);
const boats = [];
for (let i = 0; i < 9; i++) boats.push({ p: place(0.357 + i * 0.0185, 0.866), turn: Math.PI + between(-0.05, 0.05) });
for (let i = 0; i < 4; i++) boats.push({ p: place(0.349, 0.835 - i * 0.024), turn: between(-0.04, 0.04) });
for (const [x, z, turn] of [[0.43, 0.6, Math.PI - 0.15], [0.62, 0.42, 2.2], [0.24, 0.35, -2.4]]) boats.push({ p: place(x, z), turn });
const inColors = (colors) => boats.map((b) => ({ ...b, color: pick(colors) }));
many(hullGeo, above({ roughness: 0.35, side: THREE.DoubleSide }), inColors(['#f4f4f0', '#eef2f4', '#dfe9ee']));
many(deckGeo, above({ roughness: 0.8, side: THREE.DoubleSide }), inColors(['#5b8f8a', '#7a9a6a', '#93735a']));
many(cabinGeo, above({ roughness: 0.45 }), inColors(['#f6f6f3']));

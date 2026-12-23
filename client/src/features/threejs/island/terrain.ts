// 島の形：断面の線を1周させた台地を、割れた岩の面で削る。単位はm
import * as THREE from "three";

const { smoothstep, lerp } = THREE.MathUtils;

/** 建物を置く場所。地面を平らにならしておく */
export const PLACES = {
  lighthouse: { x: -13, z: -2, y: 11.2, r: 6.6 },
  house: { x: 9.5, z: 0.5, y: 8.4, r: 7.4 },
} as const;

/** 家の戸口から灯台の戸口までの小道（xとz） */
const PATH = [[7.6, 5.2], [4.5, 6.8], [0.5, 6.2], [-4, 4.6], [-8, 4.4], [-11.4, 2.9]] as const;
/** 小道からの距離（m） */
export function toPath(x: number, z: number) {
  let best = Infinity;
  for (let i = 1; i < PATH.length; i++) {
    const [ax, az] = PATH[i - 1], [bx, bz] = PATH[i], dx = bx - ax, dz = bz - az;
    const t = THREE.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

/** 3つの整数から、毎回同じ乱数（32ビットの整数）を作る */
function hash(x: number, y: number, z: number) {
  let h = Math.imul(x, 0x8da6b343) ^ Math.imul(y, 0xd8163841) ^ Math.imul(z, 0xcb1ab31f);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
  return (h ^ (h >>> 15)) >>> 0;
}
/** なめらかなノイズ（-1〜1くらい）。マス目の角の乱数を、なめらかに混ぜる */
export function noise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const corner = (i: number, j: number) => hash(ix + i, iy + j, 11) / 0xffffffff * 2 - 1;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(corner(0, 0), corner(1, 0), u), lerp(corner(0, 1), corner(1, 1), u), v);
}

/** 平らな面の組み合わせで変わるノイズ（-1〜1）。立方体を6つの四面体に分け、角の乱数をまっすぐ結ぶ */
function facet(x: number, y: number, z: number) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz;
  const corner = (i: number, j: number, k: number) => hash(ix + i, iy + j, iz + k) / 0xffffffff * 2 - 1;
  const a = corner(0, 0, 0), d = corner(1, 1, 1);
  if (fx >= fy && fy >= fz) return a * (1 - fx) + corner(1, 0, 0) * (fx - fy) + corner(1, 1, 0) * (fy - fz) + d * fz;
  if (fx >= fz && fz >= fy) return a * (1 - fx) + corner(1, 0, 0) * (fx - fz) + corner(1, 0, 1) * (fz - fy) + d * fy;
  if (fz >= fx && fx >= fy) return a * (1 - fz) + corner(0, 0, 1) * (fz - fx) + corner(1, 0, 1) * (fx - fy) + d * fy;
  if (fz >= fy && fy >= fx) return a * (1 - fz) + corner(0, 0, 1) * (fz - fy) + corner(0, 1, 1) * (fy - fx) + d * fx;
  if (fy >= fz && fz >= fx) return a * (1 - fy) + corner(0, 1, 0) * (fy - fz) + corner(0, 1, 1) * (fz - fx) + d * fx;
  return a * (1 - fy) + corner(0, 1, 0) * (fy - fx) + corner(1, 1, 0) * (fx - fz) + d * fz;
}

/** 岩の割れ目：3つの向きに並ぶ面で、岩をかたまりに分ける。割れ目の深さと、かたまりごとの張り出しを返す */
const joint = { open: 0, block: 0 };
function crackAt({ x, y, z }: THREE.Vector3, n: THREE.Vector3, size: number, seed: number) {
  const bend = noise(x / size * 0.45 + seed, y / size * 0.45 + z / size * 0.3) * 0.7;        // 割れ目をゆるく曲げる
  joint.open = joint.block = 0;
  JOINTS.forEach(([jx, jy, jz, wide], k) => {
    const at = (x * jx + y * jy + z * jz) / (size * wide) + bend + seed, slab = Math.round(at);
    // 地面と平行な割れ目は見えない。向きが近い所ほど弱くする
    const seen = 1 - smoothstep(Math.abs(n.x * jx + n.y * jy + n.z * jz), 0.55, 0.95);
    const here = Math.floor(at), strong = 0.25 + 0.75 * hash(here, k + 3, seed) / 0xffffffff;   // 割れ目の深さは、1本ずつ違う
    const open = (1 - smoothstep(0.5 - Math.abs(at - slab), 0.008, 0.075)) * seen * strong;
    joint.open = Math.max(joint.open, open);
    joint.block += (hash(slab, k, seed) / 0xffffffff - 0.5) * seen * smoothstep(0.5 - Math.abs(at - slab), 0, 0.075);   // 割れ目の所では0にして、段差をつなぐ
  });
}
const JOINTS = [[0.85, 0.12, 0.51, 1], [-0.16, 0.98, 0.1, 0.62], [-0.5, 0.2, 0.84, 1.3]] as const;   // 面の向きと、間隔の割合

/** 台地の縁までの距離。向きaごとに変えて、岬や入り江を作る */
const edgeAt = (a: number) => {
  const c = Math.cos(a), s = Math.sin(a), round = 1 / Math.hypot(c / 27, s / 15.5);   // だ円
  return round * (1 + 0.1 * Math.sin(a * 3 + 0.6) + 0.06 * Math.sin(a * 5 + 2.1) + 0.09 * noise(c * 3.1 + 7, s * 3.1));
};
/** 縁から海の中までの、横の長さ。短いほど切り立つ */
const skirtAt = (a: number) => 6 + 12 * smoothstep(Math.sin(a - 0.75), -0.1, 1) + 2.5 * noise(Math.cos(a) * 2.3, Math.sin(a) * 2.3 + 20);

/** 台地の上の、地面の高さ */
export function groundAt(x: number, z: number) {
  let y = 9 - 0.075 * x + 0.9 * noise(x / 11 + 3, z / 11) + 0.35 * noise(x / 4 + 9, z / 4);
  for (const place of Object.values(PLACES)) {
    const far = Math.hypot(x - place.x, z - place.z);
    y = lerp(place.y, y, smoothstep(far, place.r * 0.72, place.r * 1.75));
  }
  return y;
}

type Point = [x: number, y: number, z: number];
/** 島の本体。uが1周の向き（0〜1）、vが頂上（0）から海の中（1）まで */
function islandShape(u: number, v: number): Point {
  const a = u * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), edge = edgeAt(a), top = 0.4;
  if (v < top) return [c * edge * v / top, groundAt(c * edge * v / top, s * edge * v / top), s * edge * v / top];
  const t = (v - top) / (1 - top), skirt = skirtAt(a), r = edge + skirt * t;
  // 斜面の途中と水際に、平らな岩棚を作る。すそが広い所ほど、はっきりした棚になる
  const shift = 0.9 * noise(c * 2.6 + 5, s * 2.6), steps = Math.sin(t * 4 * Math.PI + shift * 2) - Math.sin(shift * 2);   // 棚の高さは、場所ごとに上下する
  const step = t + steps / (4 * Math.PI) * smoothstep(skirt, 7, 15) * (0.75 + 0.35 * noise(c * 5 + 11, s * 5));
  return [c * r, lerp(groundAt(c * edge, s * edge), -5, smoothstep(step, -0.12, 1.02)), s * r];
}
/** 海から突き出た岩。平たい球を、縦に沈める */
const boulderShape = (x: number, z: number, size: number, tall: number) => (u: number, v: number): Point => {
  const a = u * 2 * Math.PI, e = v * Math.PI * 0.72, wide = size * (1 + 0.25 * noise(Math.cos(a) * 1.7 + x, Math.sin(a) * 1.7 + z));
  return [x + Math.cos(a) * Math.sin(e) * wide, tall * Math.cos(e) - 0.3 * tall, z + Math.sin(a) * Math.sin(e) * wide * 0.8];
};

/** 形を網にして、面の向きに沿って岩を割る。topが高いほど、上の面をなだらかに残す */
function carve(shape: (u: number, v: number) => Point, around: number, down: number, soft: boolean) {
  const position = new Float32Array((around * (down + 1)) * 3), rock = new Float32Array((around * (down + 1)) * 3), index: number[] = [];
  const p = new THREE.Vector3(), q = new THREE.Vector3(), side = new THREE.Vector3(), below = new THREE.Vector3(), n = new THREE.Vector3();
  for (let j = 0; j <= down; j++) for (let i = 0; i < around; i++) {
    const u = i / around, v = Math.max(j / down, 0.002), at = j * around + i;
    p.set(...shape(u, v));
    side.set(...shape(u + 0.004, v)).sub(q.set(...shape(u - 0.004, v)));
    below.set(...shape(u, Math.min(v + 0.004, 1.004))).sub(q.set(...shape(u, v - 0.004)));
    n.crossVectors(side, below).normalize();
    if (n.y < -0.2 || n.lengthSq() < 0.5) n.set(0, 1, 0);
    // 台地の上は土と草に覆われ、ところどころで岩が顔を出す
    const bare = soft ? Math.max(1 - smoothstep(n.y, 0.8, 0.95), smoothstep(noise(p.x / 6 + 40, p.z / 6), 0.3, 0.62)) : 1;
    const flat = soft ? Object.values(PLACES).reduce((keep, o) => keep * smoothstep(Math.hypot(p.x - o.x, p.z - o.z), o.r * 0.72, o.r * 1.1), 1) : 1;
    // 大きな割れ目でかたまりに分け、面を段々に細かく欠く
    crackAt(p, n, 6.5, 1);
    let push = joint.block * 1.25 - joint.open * 0.7, crack = joint.open;
    crackAt(p, n, 2.3, 5);
    push += joint.block * 0.34 - joint.open * 0.2;
    crack = Math.max(crack, joint.open * 0.7);
    const { x, y, z } = p;
    push += facet((x + z * 0.4) / 5.2, (y + x * 0.2) / 3.6, (z - x * 0.4) / 5.2) * 1.15;
    push += facet((x * 0.8 - y * 0.5) / 1.9 + 7, (y + z * 0.35) / 1.4, z / 1.9) * 0.36 + facet(x / 0.8 + y * 0.3, y / 0.6 + 3, z / 0.8 - y * 0.4) * 0.13;
    const amount = lerp(0.06, 1, bare) * flat;
    p.addScaledVector(n, push * amount);
    p.toArray(position, at * 3);
    rock.set([bare * flat, crack * amount, soft ? 1 - smoothstep(toPath(p.x, p.z), 0.45, 1.05) : 0], at * 3);
    if (j < down) {
      const next = j * around + (i + 1) % around;
      index.push(at, next, at + around, next, next + around, at + around);
    }
  }
  return { position, rock, index };
}

/** 水際の場所。中心から見た向きaで、斜面が海面と交わる所を探す */
export function shoreAt(a: number) {
  let v = 0.4;
  while (v < 1 && islandShape(a / (2 * Math.PI), v)[1] > 0.4) v += 0.005;
  const [x, , z] = islandShape(a / (2 * Math.PI), v);
  return { x, z };
}

/** 海から突き出た岩の置き場所：中心のxとz、大きさ、高さ（m） */
const BOULDERS = [
  [-39, 9, 4.6, 5.2], [-44, 3, 2.6, 2.6], [-33, 17, 3.0, 2.6], [-24, 22.5, 2.4, 1.9], [-10, 24, 3.4, 2.4], [-3, 27.5, 1.8, 1.3],
  [8, 25, 2.5, 1.8], [21, 21.5, 3.2, 2.7], [29, 15, 2.2, 1.7], [38, 6, 4.2, 3.7], [43, 12, 2.2, 1.5], [36, -9, 3.4, 2.8], [-34, -16, 3.8, 3.4], [50, -1, 2.0, 1.4],
] as const;

/** 島と、まわりの岩を、1つの形にまとめる。rockは、岩が見えている割合・割れ目の深さ・小道の近さ */
export function buildTerrain(modest: boolean) {
  const fine = modest ? 0.5 : 1;
  const parts = [
    carve(islandShape, 560 * fine, 200 * fine, true),
    ...BOULDERS.map(([x, z, size, tall]) => carve(boulderShape(x, z, size, tall), 80 * fine, 48 * fine, false)),
  ];
  const position = new Float32Array(parts.reduce((sum, part) => sum + part.position.length, 0));
  const rock = new Float32Array(position.length), index: number[] = [];
  let from = 0;
  for (const part of parts) {
    position.set(part.position, from * 3);
    rock.set(part.rock, from * 3);
    for (const i of part.index) index.push(i + from);
    from += part.position.length / 3;
  }
  const terrain = new THREE.BufferGeometry();
  terrain.setAttribute("position", new THREE.BufferAttribute(position, 3));
  terrain.setAttribute("rock", new THREE.BufferAttribute(rock, 3));
  terrain.setIndex(index);
  terrain.computeVertexNormals();
  return terrain;
}

/** 草を生やす場所。土の見えている、水平に近い三角形を、広さに比例した確率で選ぶ。返すのは、x・y・zと乱数の並び */
export function grassSpots(terrain: THREE.BufferGeometry, count: number) {
  const { position: p, normal: n, rock } = terrain.attributes, index = terrain.index!.array;
  const total: number[] = [], faces: number[] = [];
  let sum = 0;
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2];
    const x = p.getX(a), y = p.getY(a), z = p.getZ(a);
    if (rock.getX(a) > 0.42 || rock.getZ(a) > 0.35 || n.getY(a) < 0.72 || y < 3.2 || underRoof(x, z)) continue;
    sum += Math.abs((p.getX(b) - x) * (p.getZ(c) - z) - (p.getX(c) - x) * (p.getZ(b) - z));   // 真上から見た広さ
    total.push(sum);
    faces.push(i);
  }
  const spots = new Float32Array(count * 4);
  for (let k = 0; k < count; k++) {
    const random = (salt: number) => hash(k, salt, 7) / 0xffffffff, goal = random(1) * sum;
    let low = 0, high = total.length - 1;                                                     // 足し合わせた広さの表から、当たる三角形を二分探索で探す
    while (low < high) { const mid = (low + high) >> 1; if (total[mid] < goal) low = mid + 1; else high = mid; }
    let u = random(2), v = random(3);
    if (u + v > 1) [u, v] = [1 - u, 1 - v];
    const [a, b, c] = [0, 1, 2].map((i) => index[faces[low] + i]);
    const mix = (get: (i: number) => number) => get(a) + (get(b) - get(a)) * u + (get(c) - get(a)) * v;
    spots.set([mix((i) => p.getX(i)), mix((i) => p.getY(i)), mix((i) => p.getZ(i)), random(4)], k * 4);
  }
  return spots;
}
/** 建物の土台と重なる所か */
function underRoof(x: number, z: number) {
  const { lighthouse: l, house: h } = PLACES;
  return Math.hypot(x - l.x, z - l.z) < 5.5 || (Math.abs(x - h.x) < 5.6 && Math.abs(z - h.z) < 4.6);
}

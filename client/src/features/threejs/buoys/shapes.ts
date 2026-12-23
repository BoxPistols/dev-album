// 浮きの形と、塗装の汚れ。1度だけ作り、すべての浮きで使い回す
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type Point = [x: number, y: number, z: number];

/** 2つの点を結ぶ棒 */
function bar(from: Point, to: Point, radius: number) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), along = b.clone().sub(a);
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.clone().normalize());
  return new THREE.CylinderGeometry(radius, radius, along.length(), 10, 1).applyQuaternion(turn).translate(...a.add(b).multiplyScalar(0.5).toArray());
}

const DECK = 0.62, TOP = 3.55;
const half = (y: number) => 0.78 - 0.44 * ((y - DECK) / (TOP - DECK));     // やぐらの、その高さでの幅の半分
const corner = (i: number, y: number): Point => [half(y) * (i % 4 === 0 || i % 4 === 3 ? 1 : -1), y, half(y) * (i % 4 < 2 ? 1 : -1)];

/** 鉄のやぐら：4本の柱、横の枠、筋交い、はしご、つり上げ用の輪 */
export function frameShape() {
  const parts: THREE.BufferGeometry[] = [], levels = [DECK, 1.6, 2.6, TOP];
  for (let i = 0; i < 4; i++) {
    parts.push(bar(corner(i, DECK), corner(i, TOP), 0.045));
    levels.slice(1).forEach((y) => parts.push(bar(corner(i, y), corner(i + 1, y), 0.028)));
    levels.slice(0, 2).forEach((y, k) => parts.push(bar(corner(i, y), corner(i + 1, levels[k + 1]), 0.02), bar(corner(i + 1, y), corner(i, levels[k + 1]), 0.02)));
    parts.push(new THREE.TorusGeometry(0.11, 0.026, 10, 24).rotateY(i * Math.PI / 2 + 0.785).translate(1.02 * Math.cos(i * 1.5708 + 0.785), 0.7, 1.02 * Math.sin(i * 1.5708 + 0.785)));
  }
  for (let y = DECK + 0.25; y < TOP; y += 0.3) parts.push(bar([half(y) + 0.02, y, -0.17], [half(y) + 0.02, y, 0.17], 0.014));
  for (const z of [-0.17, 0.17]) parts.push(bar([half(DECK) + 0.02, DECK, z], [half(TOP) + 0.02, TOP, z], 0.02));
  return merge(parts);
}

const HULL: [r: number, y: number][] = [[0.02, -1.5], [0.42, -1.5], [0.46, -0.95], [1.1, -0.72], [1.28, -0.6], [1.3, -0.5], [1.3, 0.42], [1.285, 0.48], [1.2, 0.56], [1.17, 0.6], [0.02, 0.62]];
/** 胴。上から見ると円、横から見ると、下がすぼまった筒 */
export const hullShape = () => new THREE.LatheGeometry(HULL.map(([r, y]) => new THREE.Vector2(r, y)), 96);

/** 胴に巻いた、ゴムの帯 */
export const fenderShape = () => merge([0.02, 0.32].map((y) => new THREE.TorusGeometry(1.31, 0.075, 14, 96).rotateX(Math.PI / 2).translate(0, y, 0)));

/** 灯具の台・電池の箱・太陽電池の枠 */
export function fittingShape() {
  const parts: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(0.42, 0.42, 0.05, 40).translate(0, TOP + 0.02, 0), new THREE.CylinderGeometry(0.14, 0.17, 0.2, 32).translate(0, TOP + 0.14, 0), new THREE.CylinderGeometry(0.17, 0.1, 0.09, 32).translate(0, TOP + 0.62, 0), new THREE.CylinderGeometry(0.34, 0.34, 0.12, 40).translate(0, 0.68, 0)];
  for (let i = 0; i < 4; i++) parts.push(new THREE.BoxGeometry(0.62, 0.5, 0.035).rotateX(-0.42).translate(0, 1.32, 0.86).rotateY((i * Math.PI) / 2));
  return merge(parts);
}

/** 太陽電池の面 */
export const panelShape = () => merge([0, 1, 2, 3].map((i) => new THREE.PlaneGeometry(0.56, 0.44).translate(0, 0, 0.02).rotateX(-0.42).translate(0, 1.32, 0.86).rotateY((i * Math.PI) / 2)));

/** 目印。赤は円すい、緑は筒 */
export const markShape = (kind: "cone" | "can") => {
  const wall = kind === "cone" ? new THREE.CylinderGeometry(0.2, 0.86, 1.2, 72, 1, true) : new THREE.CylinderGeometry(0.66, 0.66, 1.15, 72, 1, true);
  return wall.translate(0, 2.72, 0);
};

export const LAMP_AT = TOP + 0.4;
/** 灯具のレンズ。横の溝で、光を水平に集める */
export const lensShape = () => new THREE.LatheGeometry(Array.from({ length: 41 }, (_, i) => new THREE.Vector2(0.15 + 0.012 * Math.abs(Math.sin((i / 40) * Math.PI * 8)), (i / 40 - 0.5) * 0.34)), 48);

function merge(parts: THREE.BufferGeometry[]) {
  const whole = mergeGeometries(parts.map((part) => (part.index ? part.toNonIndexed() : part)));
  parts.forEach((part) => part.dispose());
  return whole;
}

/** 0〜1の、場所ごとに決まったばらつき。左右がつながる */
const speck = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x: number, y: number, across: number) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const at = (p: number, q: number) => speck((p + across) % across, q);
  return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
}

/** 塗装の色と、ざらつき。さびの筋・色あせ・水ぎわの藻・鳥のふん */
export function paintMaps(paint: string, waterline: number, band: [from: number, to: number] | null) {
  const w = 512, h = 512, color = new Uint8Array(w * h * 4), rough = new Uint8Array(w * h * 4);
  const base = new THREE.Color(paint), rust = new THREE.Color("#5a2c14"), algae = new THREE.Color("#23301c"), chalk = new THREE.Color("#d8d3c6"), white = new THREE.Color("#e8e6df"), c = new THREE.Color();
  const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = i / w, v = j / h;                                                   // vは、下が0・上が1
    const cloud = 0.5 * noise(u * 6, v * 5, 6) + 0.3 * noise(u * 14, v * 12, 14) + 0.2 * noise(u * 40, v * 34, 40);
    const fine = noise(u * 180, v * 180, 180);
    const drip = step(0.62, 0.95, noise(u * 34, v * 1.3 + 7, 34)) * step(0.2, 0.75, cloud);   // 縦に長いむらが、垂れた筋になる
    c.copy(band && v > band[0] && v < band[1] ? white : base).multiplyScalar(0.82 + 0.36 * cloud);
    c.lerp(chalk, 0.1 * step(0.45, 0.8, cloud) + 0.05 * fine);                    // 日に焼けて、白っぽくなった所
    const rusty = Math.min(1, 0.75 * drip + step(0.72, 0.8, cloud + 0.18 * fine));
    c.lerp(rust, rusty * 0.72);
    const wet = waterline > 0 ? 1 - step(waterline - 0.03, waterline + 0.05 + 0.05 * cloud, v) : 0;
    c.lerp(algae, 0.86 * wet);
    const drop = step(0.78, 0.86, noise(u * 26, v * 2.2 + 3, 26)) * step(0.86, 0.98, v + 0.1 * cloud);
    c.lerp(chalk, 0.7 * drop);
    const k = (j * w + i) * 4;
    color.set([...c.convertLinearToSRGB().toArray().map((x) => Math.min(255, x * 255)), 255], k);
    rough.set([255, Math.min(255, (0.42 + 0.35 * rusty + 0.18 * cloud - 0.25 * wet) * 255), 0, 255], k);
  }
  const map = texture(color, w, h, THREE.SRGBColorSpace), roughnessMap = texture(rough, w, h, THREE.NoColorSpace);
  return { map, roughnessMap };
}

function texture(data: Uint8Array, w: number, h: number, colorSpace: THREE.ColorSpace) {
  const made = new THREE.DataTexture(data, w, h);
  Object.assign(made, { colorSpace, wrapS: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true });
  return made;
}

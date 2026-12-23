// ---- 架空の港の水深データ（N×Nの格子・単位はm・陸はNaN） ----
const N = 256;         // 格子の目の数（一辺）
const SIZE = 10;       // 3D上の一辺の長さ（10 = 1000mとみなす）
function hash(x, y) { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
function smooth(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// 細かさを変えながら4回重ねる。shapeで、1回分の形を変えられる
function layered(x, y, step, shape) {
  let sum = 0, amount = 0.5, scale = 1;
  for (let i = 0; i < 4; i++) { sum += amount * shape(smooth(x * scale, y * scale)); scale *= step; amount *= 0.5; }
  return sum;
}
const fbm = (x, y) => layered(x, y, 2, (v) => v);                                // なだらかな起伏
const ridge = (x, y) => layered(x, y, 2.1, (v) => 1 - Math.abs(v * 2 - 1));      // とがった起伏。岩場に使う

const shoreAt = (x) => 0.8 + 0.05 * Math.sin(x * 6.5);            // 岸の位置（南北の割合）
const inHarbor = (x, z) => x > 0.34 && x < 0.52 && z > 0.7 && z < 0.88;
// x：東向き0〜1、z：南向き0〜1。南の端に陸と港がある
function depthAt(x, z) {
  const shore = shoreAt(x);
  if (inHarbor(x, z)) return 4.5 + (fbm(x * 9, z * 9) - 0.5);
  if (z > shore) return NaN;                                       // 陸
  const off = shore - z;
  let d = 1 + 26 * Math.min(1, off / 0.8) + (fbm(x * 5, z * 5) - 0.5) * 5;
  const reef = Math.exp(-((x - 0.76) ** 2 + (z - 0.33) ** 2) / 0.006);
  d -= reef * (4 + 7 * ridge(x * 14, z * 14));                     // 沖の岩礁
  const rocky = Math.max(0, fbm(x * 3 + 7, z * 3 + 2) - 0.52) * 6;
  d -= rocky * ridge(x * 22, z * 22) * Math.min(1, off * 5);       // 岩場
  const sand = 1 - Math.min(1, rocky * 2);                         // 岩場でない所には、砂の波ができる
  d += Math.sin((z * 1.2 + x * 0.35 + fbm(x * 4, z * 4) * 0.3) * 150) * 0.16 * sand;
  const dredged = Math.abs(x - 0.43) < 0.03 && z > 0.48 && z < 0.74;                 // 船のために掘った航路
  if (dredged) d = Math.max(d, 6.5 + fbm(x * 30, z * 30) * 0.4);
  return Math.max(0.5, d);
}
// n×nの格子の目ごとに、水深を読み取る。行ごとに並べた1列の配列になる
function sampleGrid(n) {
  const values = new Float32Array(n * n);
  for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) values[iz * n + ix] = depthAt(ix / (n - 1), iz / (n - 1));
  return values;
}
const depth = sampleGrid(N);

// ---- 質感：漆喰・石積み・木の、色と凹凸の画像を計算で作る ----
const MAP = 512;                                         // 画像の一辺（画素）
const limit = (v) => Math.min(1, Math.max(0, v));
const ramp = (a, b, v) => { const t = limit((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// 端と端がつながる、なめらかな乱れ（0〜1）。粗い乱れに、細かい乱れを半分ずつの強さで重ねる
function cloud(cells, layers, seed) {
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const out = new Float32Array(MAP * MAP);
  for (let k = 0, n = cells, amp = 0.5; k < layers; k++, n *= 2, amp /= 2) {
    const dots = Float32Array.from({ length: n * n }, rand);   // 格子の点ごとの乱数
    for (let y = 0, i = 0; y < MAP; y++) {
      const v = y / MAP * n, row = Math.floor(v), ty = ramp(0, 1, v - row);
      const a = row * n, b = (row + 1) % n * n;          // 上の行と下の行。最後の行は、最初の行へ戻る
      for (let x = 0; x < MAP; x++, i++) {
        const u = x / MAP * n, left = Math.floor(u), right = (left + 1) % n, tx = ramp(0, 1, u - left);
        const above = dots[a + left] * (1 - tx) + dots[a + right] * tx;
        const below = dots[b + left] * (1 - tx) + dots[b + right] * tx;
        out[i] += amp * (above * (1 - ty) + below * ty);
      }
    }
  }
  return out;
}
// 1画素ずつ値を決めて、画像にする
function paintMap(pick, isColor = false) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = MAP;
  const g = canvas.getContext('2d'), image = g.createImageData(MAP, MAP);
  for (let i = 0; i < MAP * MAP; i++) {
    const [r, gr, b] = pick(i);
    image.data.set([r * 255, gr * 255, b * 255, 255], i * 4);
  }
  g.putImageData(image, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;                                    // 斜めから見ても、ぼやけにくくする
  if (isColor) map.colorSpace = THREE.SRGBColorSpace;    // 色の画像だけ、画面と同じ色の表し方だと伝える
  return map;
}
// 高さの表から、面の向き（法線）の画像を作る。隣との高さの差が、面の傾きになる
function normalMap(height, steep) {
  return paintMap((i) => {
    const x = i % MAP, y = (i - x) / MAP;
    const at = (px, py) => height[(py + MAP) % MAP * MAP + (px + MAP) % MAP];
    const n = [(at(x - 1, y) - at(x + 1, y)) * steep, (at(x, y + 1) - at(x, y - 1)) * steep, 1];
    const l = Math.hypot(...n);
    return n.map((c) => c / l * 0.5 + 0.5);              // -1〜1の向きを、0〜1の色にしまう
  });
}
const broad = cloud(4, 5, 23), fine = cloud(32, 4, 11), speck = cloud(128, 2, 41);   // 粗い・細かい・ごく細かい

// 漆喰：こての跡のゆるい起伏に、細かいざらつき
const plaster = {
  map: paintMap((i) => {
    const k = 0.93 + (broad[i] - 0.5) * 0.18 + (speck[i] - 0.5) * 0.04;
    return [k, k * 0.995, k * 0.985];
  }, true),
  normalMap: normalMap(fine.map((v, i) => broad[i] * 1.6 + v * 0.5 + speck[i] * 0.16), 5),
  roughnessMap: paintMap((i) => { const r = 0.72 + (fine[i] - 0.5) * 0.5; return [r, r, r]; }),
};

// 石積み：段ごとに半分ずらした四角い石。目地がへこみ、石ごとに高さと色が少し違う
const ROWS = 4, COLUMNS = 6;
const stoneHeight = new Float32Array(MAP * MAP), stoneTone = new Float32Array(MAP * MAP);
for (let i = 0; i < MAP * MAP; i++) {
  const v = Math.floor(i / MAP) / MAP * ROWS, row = Math.floor(v);
  const u = (i % MAP / MAP * COLUMNS + (row % 2) / 2) % COLUMNS, column = Math.floor(u);
  const pick = Math.abs(Math.sin(row * 127.1 + column * 311.7) * 43758.5453) % 1;   // 石ごとの乱数
  const across = Math.min(u - column, column + 1 - u) * 1.5, along = Math.min(v - row, row + 1 - v);
  const wobble = (broad[i] - 0.5) * 0.14 + (fine[i] - 0.5) * 0.1;
  const face = ramp(0.03, 0.16, Math.min(across, along) + wobble);   // 石の面なら1、目地なら0
  stoneHeight[i] = face * (0.75 + pick * 0.25 + (fine[i] - 0.5) * 0.35) + speck[i] * 0.1;
  stoneTone[i] = face * (0.62 + pick * 0.3 + (broad[i] - 0.5) * 0.4) + (1 - face) * 0.34;
}
const stone = {
  map: paintMap((i) => {
    const k = limit(stoneTone[i] + (speck[i] - 0.5) * 0.12);
    return [k, k * 0.97, k * 0.92];
  }, true),
  normalMap: normalMap(stoneHeight, 7),
};

// 木：縦に長く引き伸ばした縞を、ゆるい乱れで曲げる
const grain = new Float32Array(MAP * MAP);
for (let i = 0; i < MAP * MAP; i++) {
  const x = i % MAP, y = Math.floor(i / MAP), slow = (n) => Math.floor(y / n) * MAP + x;
  const bend = broad[slow(4)] * 34 + fine[slow(8)] * 5;
  const ring = Math.sin(x / MAP * 9 * 2 * Math.PI + bend);
  grain[i] = 0.5 + ring * 0.35 + (fine[slow(16)] - 0.5) * 0.9;
}
const wood = {
  map: paintMap((i) => { const k = 0.62 + limit(grain[i]) * 0.38; return [k, k * 0.95, k * 0.88]; }, true),
  normalMap: normalMap(grain, 0.7),
};
// 木の画像は上下の端がつながらないので、1枚ごとに折り返して並べる
for (const map of Object.values(wood)) map.wrapT = THREE.MirroredRepeatWrapping;

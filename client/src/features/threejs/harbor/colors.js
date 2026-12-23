// ---- 水深を色にする（浅い→深い） ----
const STOPS = ['#f2e2b0', '#9fdccb', '#45b0cc', '#2577b3', '#1b4a86', '#162f5c']
  .map((h) => new THREE.Color(h));
const LAND = new THREE.Color('#cfcfcc');
const MAX_DEPTH = 26;
// 水深d(m)の色を返す。stepを渡すと、その幅(m)の段に丸める
function colorOfDepth(d, out, step = 0) {
  if (Number.isNaN(d)) return out.copy(LAND);
  if (step > 0) d = (Math.floor(d / step) + 0.5) * step;
  const t = Math.min(1, Math.max(0, d / MAX_DEPTH)) * (STOPS.length - 1);
  const k = Math.min(STOPS.length - 2, Math.floor(t));
  return out.copy(STOPS[k]).lerp(STOPS[k + 1], t - k);             // 隣り合う2色の間を補間
}
function paintByDepth(geo, step = 0) {
  const col = new Float32Array(N * N * 3), c = new THREE.Color();
  for (let i = 0; i < N * N; i++) {
    colorOfDepth(depth[i], c, step);
    col.set([c.r, c.g, c.b], i * 3);
  }
  const { color } = geo.attributes;                                // 前に塗った色
  if (color) color.copyArray(col).needsUpdate = true;              // あれば、同じ場所へ書き写す
  else geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

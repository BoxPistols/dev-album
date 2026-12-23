// ---- 格子から地形の形を作る ----
const M_PER_UNIT = 100;         // 3Dの1単位 = 100m
const EXAG = 6;                 // 高さの強調。1にすると実際の縮尺（とても平たい）
const BASE_Y = -28 * EXAG / M_PER_UNIT - 0.3;    // 模型の底の高さ
// 陸（値のない目）は、水面のすぐ下に沈めておく。陸の形は、別の部品で上にかぶせる
const heightOf = (d) => (Number.isNaN(d) ? -0.04 : -d * EXAG / M_PER_UNIT);
const across = (i, n = N) => (i / (n - 1) - 0.5) * SIZE;   // 格子の目の番号から、3Dの位置へ
// valuesはn×nの格子の水深。目の数を変えて読み取ったデータも、そのまま渡せる
function buildTerrain(material, values = depth) {
  const n = Math.sqrt(values.length), geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2);
  for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
    const i = iz * n + ix;
    pos.set([across(ix, n), heightOf(values[i]), across(iz, n)], i * 3);
    uv.set([(ix + 0.5) / n, (iz + 0.5) / n], i * 2);
  }
  const index = [];
  for (let iz = 0; iz < n - 1; iz++) for (let ix = 0; ix < n - 1; ix++) {
    const a = iz * n + ix, b = a + 1, c = a + n, d = c + 1;
    index.push(a, c, b, b, c, d);   // 1マスを2つの三角形に
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = mesh.receiveShadow = true;
  if (material && 'aoMap' in material) material.aoMap = shadeOfTerrain(pos, n);
  return mesh;
}

// くぼみの暗さ：各点から8方向を見て、周りの高い所に空がどれだけ隠されるかを測り、画像に残す
function shadeOfTerrain(pos, n) {
  const data = new Uint8Array(n * n * 4), step = SIZE / (n - 1), far = n / 12;
  for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
    const i = iz * n + ix, y = pos[i * 3 + 1];
    let hidden = 0;
    for (let k = 0; k < 8; k++) {
      const dx = Math.cos(k * Math.PI / 4), dz = Math.sin(k * Math.PI / 4);
      let top = 0;
      for (let r = 1; r < far; r++) {
        const jx = Math.round(ix + dx * r), jz = Math.round(iz + dz * r);
        if (jx < 0 || jz < 0 || jx >= n || jz >= n) break;       // 模型の外
        top = Math.max(top, (pos[(jz * n + jx) * 3 + 1] - y) / (r * step));
      }
      hidden += Math.sin(Math.atan(top)) / 8;
    }
    data.fill(255 * (1 - Math.min(1, hidden * 1.3)), i * 4, i * 4 + 4);
  }
  const map = new THREE.DataTexture(data, n, n);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// ---- 切り口：模型の四方を、地層の色で埋める ----
const layers = new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide });
layers.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
    .replace('#include <color_fragment>', `#include <color_fragment>
      float layer = vAt.y * 9.0 + sin(vAt.x * 1.3 + vAt.z * 1.7) * 0.5;
      layer += sin(vAt.x * 3.1 - vAt.z * 2.3) * 0.2;
      float band = fract(sin(floor(layer) * 91.7) * 437.5);          // 層ごとに違う値
      diffuseColor.rgb = mix(vec3(0.33, 0.27, 0.21), vec3(0.56, 0.49, 0.39), band);
      diffuseColor.rgb *= 0.88 + 0.12 * smoothstep(0.0, 0.12, fract(layer));`);
};
// 上の線と下の線の間を、縦の面で埋める。線は[x, 上のy, z, 下のy]の並び
function buildWall(line, material) {
  const pos = [], idx = [];
  line.forEach(([x, top, z, bottom], i) => {
    pos.push(x, top, z, x, bottom, z);
    if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
// 切り口：地形と同じ水深から4辺の端の高さを求め、底まで面で埋める
function buildSides(values = depth) {
  const n = Math.sqrt(values.length), last = n - 1, sides = new THREE.Group();
  // 辺ごとに、k番目の目の番号（横と縦）。どの辺も、外から見て左から右へたどる
  const edges = [
    (k) => [last - k, 0], (k) => [0, k], (k) => [k, last], (k) => [last, last - k],
  ];
  for (const at of edges) {
    const line = Array.from({ length: n }, (_, k) => {
      const [ix, iz] = at(k);
      return [across(ix, n), heightOf(values[iz * n + ix]), across(iz, n), BASE_Y];
    });
    sides.add(buildWall(line, layers));
  }
  return sides;
}

// ---- 見る位置：模型（幅size・上端top・下端bottom）が枠の中央に収まる所まで、カメラを近づける ----
let fittedAspect;                                  // カメラを合わせたときの、枠の縦横比
function fitView(size, top, bottom, margin = 0.9) {
  fittedAspect = camera.aspect;
  camera.zoom = 1;
  camera.updateProjectionMatrix();
  const corners = [];
  for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) for (const y of [top, bottom]) {
    corners.push(new THREE.Vector3(x * size, y, z * size));
  }
  // 8つの角の、画面の上での位置。縦横とも、枠の端が-1と1になる
  const projected = () => {
    placeCamera();
    return corners.map((c) => c.clone().project(camera));
  };
  view.target.set(0, (top + bottom) / 2, 0);
  for (view.r = size * 6; view.r > size; view.r *= 0.98) {
    const ys = projected().map((p) => p.y), middle = (Math.max(...ys) + Math.min(...ys)) / 2;
    // 上下の余白をそろえる
    view.target.y += middle * Math.tan(camera.fov * Math.PI / 360) * view.r / Math.sin(view.phi);
    if (projected().some((p) => Math.max(Math.abs(p.x), Math.abs(p.y)) > margin)) break;
  }
  view.maxR = Math.max(40, view.r * 1.5);
  view.minR = size * 0.75;         // 角までの距離より大きいので、模型の中には入らない
}
Object.assign(view, { theta: 0.62, phi: 0.98 });
fitView(SIZE, 0.35, BASE_Y);
// 枠が縦長に変わったとき（スマートフォンの全画面など）は、映る範囲を広げて、模型の左右を切らない
window.addEventListener('resize', () => {
  camera.zoom = Math.min(1, camera.aspect / fittedAspect);
  camera.updateProjectionMatrix();
});

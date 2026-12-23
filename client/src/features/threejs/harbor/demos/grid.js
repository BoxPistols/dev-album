// ---- 材質：石こうのような面。三角形の辺は、面の色を決める計算の中で描く ----
const clay = new THREE.MeshStandardMaterial({ color: 0xcdcdca, roughness: 0.95 });
clay.envMapIntensity = 0.68;                             // 影の側を少し暗くして、起伏を見やすく
const wireOn = { value: 0 }, cells = { value: 1 };
clay.onBeforeCompile = (shader) => {
  Object.assign(shader.uniforms, { uWire: wireOn, uCells: cells });
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
      uniform float uCells;
      varying vec2 vGrid;`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vGrid = uv * uCells - 0.5;                         // 頂点の上で、目の番号になる`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      uniform float uWire;
      varying vec2 vGrid;`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 at = vec3(vGrid, vGrid.x + vGrid.y);          // 縦・横・斜めの辺の上で、整数になる値
      vec3 perPixel = fwidth(at);                        // となりの画素との差
      vec3 away = abs(fract(at + 0.5) - 0.5) / perPixel; // いちばん近い辺までの、画素の数
      float ink = max(1.0 - min(away.x, min(away.y, away.z)), 0.0);           // 1画素ほどの線
      float room = 1.0 / max(perPixel.x, max(perPixel.y, perPixel.z));        // 線の間の画素
      diffuseColor.rgb *= 1.0 - 0.75 * uWire * ink * smoothstep(1.0, 2.5, room);
    `);
};

// ---- 地形と切り口を、選んだ細かさで作り直す ----
const model = new THREE.Group();
scene.add(model);
function build(n) {
  model.traverse((part) => part.geometry?.dispose());    // 前の形と、くぼみの暗さの画像を捨てる
  clay.aoMap?.dispose();
  model.clear();
  const terrain = buildTerrain(clay, sampleGrid(n));
  model.add(terrain, sidesOf(terrain.geometry.attributes.position, n));
  cells.value = n;
}
// 切り口：地形の4辺の頂点を読み取り、底まで面で埋める。同じ頂点を使うので、すき間ができない
function sidesOf(pos, n) {
  const sides = new THREE.Group(), last = n - 1;
  const north = (k) => last - k, west = (k) => k * n;
  const south = (k) => last * n + k, east = (k) => (last - k) * n + last;
  for (const at of [north, west, south, east]) {
    const line = Array.from({ length: n }, (_, k) => {
      const i = at(k);                                   // その辺の、k番目の頂点の番号
      return [pos.getX(i), pos.getY(i), pos.getZ(i), BASE_Y];
    });
    sides.add(buildWall(line, layers));
  }
  return sides;
}

// ---- 読み取り欄：倍率と細かさは、見た目から読み取れないので、数で出す ----
const note = document.createElement('div');
note.style.cssText = 'position:fixed;left:12px;bottom:12px;padding:8px 12px;border-radius:8px;'
  + 'background:rgba(255,255,255,.9);color:#22333b;font:12px/1.6 system-ui,sans-serif';
document.body.append(note);

// ---- 操作：変わったものだけを、作り直すか、伸び縮みさせる ----
Object.assign(view, { theta: 3.72, phi: 0.86 });         // 起伏のある沖の側を、手前にして見る
sun.position.set(-6.4, 3.4, 3.6);                        // 光を低くして、浅い起伏にも陰を付ける
sun.intensity = 3.7;                                     // 低い光で暗くなる分を、強さで補う
const params = { exag: 6, res: 128, flat: false, wire: false }, shown = {};
listen(params, ({ exag, res, flat, wire }) => {
  if (res !== shown.res) build(res);
  if (exag !== shown.exag) {
    model.scale.y = exag / EXAG;                         // 形はEXAG倍で作ってある。比だけ伸ばす
    clay.aoMapIntensity = Math.min(1, model.scale.y);    // 平たくするほど、くぼみも明るくなる
    setFloor(BASE_Y * model.scale.y);
    fitView(SIZE, 0, BASE_Y * model.scale.y);
  }
  if (flat !== shown.flat) { clay.flatShading = flat; clay.needsUpdate = true; }
  wireOn.value = wire ? 1 : 0;
  Object.assign(shown, { exag, res, flat });
  const spacing = SIZE * M_PER_UNIT / (res - 1), triangles = (res - 1) ** 2 * 2;
  note.innerHTML = `高さ <b>${exag}倍</b><br>${res} × ${res}の目`
    + `（間隔 ${spacing.toFixed(1)}m）<br>三角形 ${triangles.toLocaleString()}枚`;
  renderer.shadowMap.needsUpdate = true;
});

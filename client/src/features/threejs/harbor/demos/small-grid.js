// ---- 高さの並びから、16個の頂点と、18枚の三角形を作る ----
const n = 4;                               // 一辺の目の数
const heights = [
  0.72, 0.9, 0.84, 0.6,
  0.5, 0.82, 0.62, 0.48,
  0.34, 0.42, 0.54, 0.26,
  0.06, 0.2, 0.16, 0,
];
// 番号iから、横（x）と奥行き（z）の位置へ戻す。0.4は、台から離して高さの棒を見せるため
const place = (y, i) => new THREE.Vector3(i % n - 1.5, y + 0.4, Math.floor(i / n) - 1.5);
const points = heights.map(place), index = [];
for (let iz = 0; iz < n - 1; iz++) for (let ix = 0; ix < n - 1; ix++) {
  const a = iz * n + ix, b = a + 1, c = a + n, d = c + 1;
  index.push(a, c, b, b, c, d);            // 1マスを2つの三角形に
}

// ---- 見せるための部品：点・棒・画像 ----
const matte = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.7 });
function copies(shape, color, matrices) {
  const mesh = new THREE.InstancedMesh(shape, matte(color), matrices.length);
  matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
  mesh.castShadow = true;
  return mesh;
}
function dots(list, radius, color) {
  const ball = new THREE.SphereGeometry(radius, 24, 16);
  return copies(ball, color, list.map((p) => new THREE.Matrix4().setPosition(p)));
}
// WebGLの線は、ほとんどの環境で1画素の太さにしかならない。辺は細い円柱で作る
function rods(pairs, radius, color) {
  const pipe = new THREE.CylinderGeometry(1, 1, 1, 12), rod = new THREE.Object3D();
  pipe.translate(0, 0.5, 0).rotateX(Math.PI / 2);      // 原点から+zへ伸びる、長さ1の円柱にする
  return copies(pipe, color, pairs.map(([from, to]) => {
    rod.position.copy(from);
    rod.lookAt(to);                        // +zの向きを、相手の点へ合わせる
    rod.scale.set(radius, radius, from.distanceTo(to));
    rod.updateMatrix();
    return rod.matrix.clone();
  }));
}
function picture(size, font, draw) {
  const paper = document.createElement('canvas'), g = paper.getContext('2d');
  paper.width = paper.height = size;
  g.font = `600 ${font}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  draw(g);
  const map = new THREE.CanvasTexture(paper);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;                      // 斜めから見ても、文字をぼかさない
  return map;
}

// ---- 台：真上から見た格子と、ix・izの目盛りを描いた板 ----
const printed = matte('#ffffff'), plain = matte('#cfccc3');
printed.map = picture(1408, 64, (g) => {
  const px = (v) => (v + 2.2) * 320;       // 3Dの位置から、画像の画素へ
  g.fillStyle = '#cfccc3';
  g.fillRect(0, 0, 1408, 1408);
  g.fillStyle = '#33444c';
  g.strokeStyle = '#98a3a8';
  g.lineWidth = 4;
  for (let i = 0; i < n; i++) {
    const p = px(i - 1.5);
    g.strokeRect(p, px(-1.5), 0, 960);
    g.strokeRect(px(-1.5), p, 960, 0);
    g.fillText(`ix ${i}`, p, px(1.85));
    g.fillText(`iz ${i}`, px(1.85), p);
  }
});
// 箱の6つの面のうち、3番目（上の面）にだけ画像を貼る
const box = new THREE.BoxGeometry(4.4, 0.12, 4.4).translate(0, -0.06, 0);
const board = new THREE.Mesh(box, [plain, plain, printed, plain, plain, plain]);
setFloor(-0.12);
contact.scale.setScalar(0.45);

// ---- 格子：面・頂点・辺・高さの棒 ----
const sheet = new THREE.BufferGeometry().setFromPoints(points);
sheet.setIndex(index);
sheet.computeVertexNormals();
const surface = new THREE.Mesh(sheet, matte('#a9c6ca'));
Object.assign(surface.material, { flatShading: true, side: THREE.DoubleSide });
board.castShadow = board.receiveShadow = surface.castShadow = surface.receiveShadow = true;
const lines = new THREE.WireframeGeometry(sheet).attributes.position, edges = [];
for (let i = 0; i < lines.count; i += 2) { // 辺ごとに、両端の点が2つずつ並んでいる
  edges.push([i, i + 1].map((k) => new THREE.Vector3().fromBufferAttribute(lines, k)));
}
scene.add(board, surface, dots(points, 0.055, '#2f4650'), rods(edges, 0.016, '#4d646e'));
scene.add(rods(points.map((p) => [p.clone().setY(0), p]), 0.01, '#7f8d93'));

// ---- 頂点の番号：いつもカメラを向く板（Sprite）に、数字の画像を貼る ----
points.forEach((p, i) => {
  const map = picture(128, 68, (g) => {
    g.fillStyle = 'rgba(255, 255, 255, 0.94)';
    g.arc(64, 64, 58, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#22333b';
    g.fillText(i, 64, 69);
  });
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false }));
  label.position.copy(p).setY(p.y + 0.22);
  label.scale.setScalar(0.27);
  label.renderOrder = 2;                   // 何かの後ろにあっても、番号は読めるようにする
  scene.add(label);
});

// ---- 選んだマス：2枚の三角形を持ち上げて、頂点を並べた向きの矢印を載せる ----
const PAIR = ['#bd560d', '#2c6fb0'], lift = new THREE.Vector3(0, 0.12, 0);
const card = new THREE.PlaneGeometry(0.44, 0.44), tiles = new THREE.Group();
scene.add(tiles);
const turnMark = (number, ink, flip) => picture(256, 112, (g) => {
  g.fillStyle = g.strokeStyle = ink;
  g.fillText(number, 128, 134);
  g.translate(128, 128);
  if (flip) g.scale(-1, 1);
  g.lineWidth = 15;
  g.arc(0, 0, 96, -2.2, -0.8, true);       // 反時計回りに、すき間を残して一周する
  g.stroke();
  g.rotate(-0.8);                          // 終わりの所に、三角の矢じりを描く
  g.beginPath();
  [[70, 8], [122, 8], [96, -36]].forEach(([x, y]) => g.lineTo(x, y));
  g.fill();
});
function showCell(cell, flip) {
  for (const part of tiles.children) {     // 前のマスの分を、GPUからも消す
    part.geometry.dispose();
    part.material.map?.dispose();
    part.material.dispose();
    part.dispose?.();                      // InstancedMeshは、並べた位置のデータも持っている
  }
  tiles.clear();
  return PAIR.map((color, k) => {
    const [p, q, r] = index.slice(cell * 6 + k * 3), order = flip ? [p, r, q] : [p, q, r];
    const face = new THREE.Triangle(points[p], points[q], points[r]);
    const middle = face.getMidpoint(new THREE.Vector3());
    const corners = order.map((i) => points[i].clone().lerp(middle, 0.08).add(lift));
    const shape = new THREE.BufferGeometry().setFromPoints(corners);
    shape.computeVertexNormals();
    const tile = new THREE.Mesh(shape, matte(color));
    tile.material.shadowSide = THREE.DoubleSide;       // 厚みのない1枚の面にも、影を落とさせる
    tile.castShadow = !flip;
    const paint = { map: turnMark(k + 1, flip ? color : '#ffffff', flip), transparent: true };
    const arrow = new THREE.Mesh(card, new THREE.MeshBasicMaterial(paint));
    arrow.position.copy(middle).setY(middle.y + 0.125);
    arrow.up.set(0, 0, -1);                // 面に沿わせ、画像の上はいつも奥（-z）へ向ける
    arrow.lookAt(face.getNormal(new THREE.Vector3()).add(arrow.position));
    const outline = corners.map((from, i) => [from, corners[(i + 1) % 3]]);
    tiles.add(tile, arrow, rods(outline, 0.026, color), dots(corners, 0.026, color));
    return order;
  });
}

// ---- 操作と、indexに入る番号の読み取り欄 ----
const note = document.createElement('div');
note.style.cssText = 'position:fixed;left:12px;bottom:12px;padding:8px 12px;border-radius:8px;'
  + 'background:rgba(255,255,255,.9);color:#22333b;font:12px/1.8 system-ui,sans-serif';
document.body.append(note);
const chip = (text, color) => `<b style="padding:2px 7px;border-radius:4px;color:#fff;`
  + `background:${color}">${text}</b>`;
const params = { cell: 4, flip: false };   // flipをtrueにすると、頂点を逆回りに並べる
listen(params, ({ cell, flip }) => {
  const ix = cell % (n - 1), iz = Math.floor(cell / (n - 1));
  const [a, c, b, , , d] = index.slice(cell * 6);
  const chips = showCell(cell, flip).map((order, k) => chip(order.join(', '), PAIR[k]));
  note.innerHTML = `マス${cell}（ix ${ix}、iz ${iz}）<br>a = ${iz} * ${n} + ${ix} = ${a}、`
    + `b ${b}、c ${c}、d ${d}<br>index.push( ${chips.join(' , ')} )`;
  renderer.shadowMap.needsUpdate = true;
});

// 望遠のレンズにして離れると、手前と奥の大きさの差が小さくなり、番号を追いやすい
camera.fov = 26;
camera.updateProjectionMatrix();
Object.assign(view, { theta: 0.42, phi: 0.78, minR: 5, maxR: 34 });
view.target.set(0.1, 0.15, 0.1);
const stepBack = () => {
  view.r = Math.max(12, 14.2 / camera.aspect);       // 縦に長い枠では、横幅が収まるまで離れる
  placeCamera();
};
stepBack();
window.addEventListener('resize', stepBack);

// ---- 見本：塗装した金属の水筒と、磨いた金属のカップ。starters/product.jsの後につなぐと動く。単位はm ----
const params = { color: '#2f5d50', key: 1 };
canvas.setAttribute('aria-label', '木の台に置いた、塗装した金属の水筒と小さなカップ。左右の矢印キーで回し、上下で高さを変える');
showTrueColors({ exposure: 0.6 });
let seed = 5; const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const P2 = (r, y) => new THREE.Vector2(Math.max(0, r), y), HALF = Math.PI / 2;
// 角を丸める曲線。(r, y)を中心に、fromからtoの向きまで回る。輪郭の線を軸のまわりに回して、形にする
const arc = (r, y, round, from, to, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(from, to, i / n); return P2(r + Math.cos(a) * round, y + Math.sin(a) * round); });
const spin = (parent, outline, material, x = 0, y = 0, z = 0) => addTo(parent, new THREE.LatheGeometry(outline, 160), material, x, y, z);

// 照明：左手前の大きな窓と、右奥の縦長の光。台の影を先に焼くので、強さを決める前に位置を決める
const key = addLamp({ at: [-1.1, 1.5, 1], aim: [0, 0.1, 0], w: 0.9, h: 0.9, power: 24, color: 0xfff6ea, near: 1, reach: 4, focus: 0.2, normalBias: 0.001, shown: false });
const edge = addLamp({ at: [1.4, 0.7, -1], aim: [0, 0.12, 0], w: 0.3, h: 1.2, power: 16, color: 0xeaf1ff, near: 1, reach: 4, focus: 0.2, normalBias: 0.001, shown: false });
const cards = addCards([[48, 0.5, 14], [-88, 0.45, 9], [168, 0.5, 9], [-128, 0.3, 7], [14, 0.6, 0], [82, 0.6, 0], [-20, 0.45, 0], [130, 0.5, 0], [-165, 0.35, 0]]);

// 材質：塗装の細かいざらつきと、磨いた金属の横の筋は、どちらも粗さの違いで見せる
const grit = canvasTexture(256, 256, (g, w, h) => {
  const image = g.createImageData(w, h);
  for (let i = 0; i < w * h; i++) { const v = 170 + rand() * 85; image.data.set([v, v, v, 255], i * 4); }
  g.putImageData(image, 0, 0);
}, { colorSpace: THREE.NoColorSpace, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
grit.repeat.set(6, 5);
const brushed = canvasTexture(8, 512, (g, w, h) => {
  for (let y = 0; y < h; y++) { const v = 150 + rand() * 105 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, w, 1); }
}, { colorSpace: THREE.NoColorSpace });
const paint = new THREE.MeshPhysicalMaterial({ roughness: 0.55, roughnessMap: grit, bumpMap: grit, bumpScale: 0.1, clearcoat: 0.4, clearcoatRoughness: 0.32 });
const steel = new THREE.MeshPhysicalMaterial({ color: 0xd8d6d2, metalness: 1, roughness: 0.24, roughnessMap: brushed, side: THREE.DoubleSide });
const rubber = matte(0x1d1d1f, 0.62);

// 形：胴・首の輪・ふた・持ち手。別の部品どうしの間には、細い溝を残す
const goods = new THREE.Group(), R = 0.036;
spin(goods, [P2(0, 0.001), ...arc(R - 0.005, 0.005, 0.004, -HALF, 0, 6), P2(R - 0.001, 0.0075)], steel);
spin(goods, [P2(R - 0.003, 0.008), ...arc(R - 0.0015, 0.0095, 0.0015, -HALF, 0, 6), P2(R, 0.05), P2(R, 0.1), P2(R, 0.15), ...arc(R - 0.016, 0.158, 0.016, 0, 1.25, 16), P2(0.0225, 0.1752)], paint);
spin(goods, [P2(0.021, 0.1745), ...arc(0.0218, 0.1762, 0.0012, -HALF, 0, 5), P2(0.023, 0.183), ...arc(0.0218, 0.1838, 0.0012, 0, HALF, 5), P2(0.018, 0.185)], steel);
spin(goods, [P2(0.02, 0.1857), ...arc(0.0232, 0.1872, 0.0015, -HALF, 0, 6), ...arc(0.0212, 0.2075, 0.0035, 0, HALF, 10), P2(0, 0.211)], rubber);
const loop = new THREE.CatmullRomCurve3([V(-0.0175, 0.207, 0), V(-0.0185, 0.222, 0), V(-0.011, 0.2335, 0), V(0.011, 0.2335, 0), V(0.0185, 0.222, 0), V(0.0175, 0.207, 0)]);
addTo(goods, new THREE.TubeGeometry(loop, 64, 0.0028, 16), rubber);
const cup = spin(goods, [P2(0, 0.001), ...arc(0.0215, 0.0045, 0.0035, -HALF, 0, 8), P2(0.0285, 0.05), ...arc(0.0279, 0.0505, 0.0007, 0, Math.PI, 8), P2(0.0238, 0.0055), P2(0, 0.0035)], steel, 0.085, 0, 0.04);

// 台：木目と、天板の丸み。木目は、色と粗さの両方に使う
const plank = canvasTexture(1024, 1024, (g, w, h) => {
  g.fillStyle = '#cdb394'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    const y = rand() * h, bend = 5 + rand() * 16;
    g.strokeStyle = `rgba(${120 + rand() * 60 | 0},${88 + rand() * 45 | 0},${58 + rand() * 32 | 0},${0.04 + rand() * 0.1})`;
    g.lineWidth = 0.5 + rand() * 1.6; g.beginPath(); g.moveTo(0, y);
    g.bezierCurveTo(w * 0.3, y + bend, w * 0.6, y - bend, w, y + bend * 0.4); g.stroke();
  }
});
const stand = addTo(scene, new THREE.LatheGeometry([P2(0, -0.03), ...arc(0.342, -0.022, 0.008, -HALF, 0), ...arc(0.342, -0.008, 0.008, 0, HALF), P2(0.2, 0), P2(0, 0)], 160),
  new THREE.MeshPhysicalMaterial({ map: plank, roughness: 0.58, clearcoat: 0.15, clearcoatRoughness: 0.4 }));
{ const { position: p, uv } = stand.geometry.attributes; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.7 + 0.5, (p.getZ(i) + p.getY(i)) / 0.7 + 0.5); }
stand.castShadow = stand.receiveShadow = false;                     // 台の影は、焼き込んだ画像で付ける
// 背景：床と壁を大きな丸みでつないだ、撮影用の紙。全周にあるので、金属の映り込みにも切れ目が出ない
const paper = matte(0xcfc9be, 0.95); paper.side = THREE.BackSide;
const room = addTo(scene, new THREE.LatheGeometry([P2(0, -0.6), P2(1.4, -0.6), ...arc(1.6, 0.4, 1, -HALF, 0, 24), P2(2.6, 1.4), ...arc(2, 1.6, 0.6, 0, HALF, 12), P2(0, 2.2)], 96), paper);
room.castShadow = room.receiveShadow = false;
addTo(scene, new THREE.CylinderGeometry(0.03, 0.03, 0.57, 48), steel, 0, -0.315, 0).castShadow = false;

scene.add(goods);
const shadows = bakeShadows(goods, [key, edge], { span: 0.72 });
[paint, steel, rubber, paper].forEach((m) => forProduct(m));
withShadows(stand.material, shadows);

Object.assign(camera, { fov: 24, near: 0.05, far: 12 });
setView({ r: 0.86, theta: 0.3, phi: 1.36, minR: 0.5, maxR: 1.4, minPhi: 0.95, maxPhi: 1.55, drift: 0.12, floor: 0.02 });
view.target.set(0.02, 0.105, 0); view.wheel = false;                // ページの一部に置くので、ホイールは縦の移動に残す
resize();
renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;   // 物も照明も動かないので、影の画像は1回だけ描く
listen(params, (p) => {
  paint.color.set(p.color);
  key.set(24 * p.key); edge.set(16 * p.key);
  shareLamps([0, 0.1, 0]);
  updateSurroundings({ center: [0, 0.12, 0], hide: [goods], show: [cards] });
});
onFrame.push((t, dt, real) => placeCamera(real));

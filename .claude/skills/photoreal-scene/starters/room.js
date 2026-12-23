// ---- 見本：室内の棚の上。sea/stage.js・sea/tools.js・starters/lamps.jsの後につなぐと動く ----
const params = { key: 30, warm: 1, exposure: 1 };
canvas.setAttribute('aria-label', '窓の光が当たる机と、器と金属の玉。矢印キーで視点を回す');
const windowLamp = addLamp({ at: [-3.95, 1.1, 1.4], aim: [-2.95, 0.95, 1.1], w: 1.5, h: 1.8, power: 30, color: 0xeaf2ff });
const bulb = addLamp({ at: [1.5, 1.9, -0.6], aim: [0.4, 0, 0.2], w: 0.24, h: 0.24, power: 90, color: 0xffc58a });
// 木の机：木目と、使って擦れた所の粗さを、同じ乱数から描く
let seed = 7; const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const grain = canvasTexture(1024, 512, (g, w, h) => {
  g.fillStyle = '#7a5233'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    const y = rand() * h, bend = 6 + rand() * 14;
    g.strokeStyle = `rgba(${40 + rand() * 60 | 0},${22 + rand() * 30 | 0},12,${0.05 + rand() * 0.18})`;
    g.lineWidth = 0.5 + rand() * 1.8; g.beginPath(); g.moveTo(0, y);
    g.bezierCurveTo(w * 0.3, y + bend, w * 0.6, y - bend, w, y + bend * 0.4); g.stroke();
  }
});
const wear = canvasTexture(512, 256, (g, w, h) => {
  g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${rand() > 0.5 ? 255 : 60},0,0,0.05)`; g.beginPath(); g.ellipse(rand() * w, rand() * h, 20 + rand() * 60, 6 + rand() * 20, rand() * 3, 0, 7); g.fill(); }
}, { colorSpace: THREE.NoColorSpace });
wear.needsUpdate = true;
const wood = new THREE.MeshPhysicalMaterial({ map: grain, roughnessMap: wear, roughness: 0.75, clearcoat: 0.25, clearcoatRoughness: 0.35 });
addTo(scene, new THREE.BoxGeometry(4, 0.08, 2.2), wood, 0, -0.04, 0);
// 部屋：床・壁・天井。カメラの後ろにある面も置く。金属や器に映り、照り返しの光にもなる
const wall = matte(0xb9b2a6, 0.95), plank = matte(0x5a4433, 0.7);
const side = (w, h, material, x, y, z, rx, ry) => addTo(scene, new THREE.PlaneGeometry(w, h).rotateX(rx).rotateY(ry), material, x, y, z);
side(8, 3.2, wall, 0, 0.8, -1.8, 0, 0); side(8, 3.2, wall, 0, 0.8, 5, 0, Math.PI);
side(6.8, 3.2, wall, -4, 0.8, 1.6, 0, Math.PI / 2); side(6.8, 3.2, wall, 4, 0.8, 1.6, 0, -Math.PI / 2);
side(8, 6.8, plank, 0, -0.8, 1.6, -Math.PI / 2, 0); side(8, 6.8, matte(0xd8d4cc, 0.95), 0, 2.4, 1.6, Math.PI / 2, 0);
// 器：輪郭の線を回して作る。口の縁に丸みを付ける
const outline = [[0, 0], [0.24, 0], [0.27, 0.02], [0.36, 0.2], [0.38, 0.36], [0.3, 0.55], [0.2, 0.66], [0.21, 0.74], [0.225, 0.755], [0.205, 0.76], [0.18, 0.66], [0.27, 0.5]];
const curve = new THREE.CatmullRomCurve3(outline.map(([x, y]) => V(x, y, 0)), false, 'centripetal');
const vase = addTo(scene, new THREE.LatheGeometry(curve.getPoints(90).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 96), glossy({ color: 0x2d5a5c, roughness: 0.45 }), -0.35, 0, 0.1);
const ball = addTo(scene, new THREE.SphereGeometry(0.22, 96, 64), matte(0xd9d4cc, 0.12, 1), 0.45, 0.22, 0.35);
const paperBox = addTo(scene, new THREE.BoxGeometry(0.5, 0.3, 0.36), matte(0xa8442e, 0.8), 0.95, 0.15, -0.25);
paperBox.rotation.y = 0.5;
addContact(-0.35, 0, 0.1, 0.85, 0.85); addContact(0.45, 0, 0.35, 0.4, 0.4, 0.6); addContact(0.95, 0, -0.25, 0.85, 0.75, 0.4).rotation.y = 0.5;
setView({ r: 3.4, theta: 0.35, phi: 1.28, minR: 1.6, maxR: 6, drift: 0 });
view.target.set(0.2, 0.32, 0);
listen(params, (p) => {
  windowLamp.set(p.key); bulb.set(90 * p.warm);
  updateSurroundings({ center: [0.2, 0.5, 0.2], hide: [vase, ball, paperBox] });
  finalPass.uniforms.uExposure.value = p.exposure;
});
onFrame.push((t, dt, real) => placeCamera(real));

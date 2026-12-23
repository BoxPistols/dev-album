// ---- 見本：雨上がりの夜の路地。sea/stage.js・sea/tools.js・starters/lamps.jsの後につなぐと動く ----
const params = { wet: 0.8, lamp: 1, exposure: 0.9 };
canvas.setAttribute('aria-label', '雨上がりの夜の路地。街灯と看板の光が、濡れた路面に映る。矢印キーで視点を回す');
let seed = 11; const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
// 夜の空：真っ黒にしない。街の光を受けた、暗い青。物の輪郭が空に溶けるのを防ぐ
scene.background = new THREE.Color(0.010, 0.013, 0.022);
scene.fog = new THREE.FogExp2(new THREE.Color(0.014, 0.015, 0.022), 0.022);   // 湿った空気。遠くの建物ほど、空の色へ近づく

// 路面：乾いたアスファルトの粒と、水のたまる所。濡れた所は、色が暗く、粗さが小さく、凹凸が水で平らになる
const SIZE = LIGHT ? 1024 : 2048;
const blob = (g, w, h, n, r0, r1, paint) => { for (let i = 0; i < n; i++) { const x = rand() * w, y = rand() * h, r = r0 + rand() * (r1 - r0); for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) if (Math.abs(x + dx - w / 2) < w / 2 + r && Math.abs(y + dy - h / 2) < h / 2 + r) paint(g, x + dx, y + dy, r); } };
const pools = canvasTexture(512, 512, (g, w, h) => {              // 白いほど水が深い
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  blob(g, w, h, 70, 24, 110, (c, x, y, r) => { const a = c.createRadialGradient(x, y, 0, x, y, r); a.addColorStop(0, 'rgba(255,255,255,0.42)'); a.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = a; c.fillRect(x - r, y - r, r * 2, r * 2); });
}, { colorSpace: THREE.NoColorSpace, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
const grit = canvasTexture(SIZE, SIZE, (g, w, h) => {              // 高さ。明るいほど高い
  g.fillStyle = '#707070'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < w * 26; i++) { const v = 60 + rand() * 170 | 0; g.fillStyle = `rgba(${v},${v},${v},0.6)`; g.beginPath(); g.arc(rand() * w, rand() * h, 0.8 + rand() * 2.6, 0, 7); g.fill(); }
}, { colorSpace: THREE.NoColorSpace, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
grit.repeat.set(6, 12);
const wetness = { value: 0.8 };
const road = new THREE.MeshStandardMaterial({ color: 0x3a3a3c, roughness: 0.92, bumpMap: grit, bumpScale: 3 });
road.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, { uWet: wetness, tPools: { value: pools } });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRoad;').replace('#include <project_vertex>', '#include <project_vertex>\nvRoad = (modelMatrix * vec4(transformed, 1.0)).xz;');
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vRoad; uniform float uWet; uniform sampler2D tPools; float film;')
    .replace('#include <color_fragment>', `#include <color_fragment>
      float deep = texture2D(tPools, vRoad / 7.0).r + 0.35 * texture2D(tPools, vRoad / 2.3 + 0.4).r;
      film = smoothstep(1.05 - uWet, 1.35 - uWet, deep);                   // 水が面になっている割合
      diffuseColor.rgb *= mix(1.0, 0.45, max(film, uWet * 0.7));           // 濡れた物は、光が中で何度も吸われて暗くなる`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(0.92, 0.5, uWet), 0.05, film);')
    .replace('#include <normal_fragment_maps>', 'vec3 flatN = normal;\n#include <normal_fragment_maps>\nnormal = normalize(mix(normal, flatN, film));');
};
const mirror = makeMirror(addTo(scene, new THREE.PlaneGeometry(12, 60).rotateX(-Math.PI / 2), road, 0, 0, -14), { size: LIGHT ? 0.5 : 0.75 });

// 建物：れんがの壁と、明かりのついた窓。窓は、部屋ごとに明るさと色を変える。全部を同じ色にすると、模型に見える
const FLOORS = 5, BAYS = 6;
function facade(night) {                                             // nightがtrueなら光る所だけ、falseなら壁の色
  return canvasTexture(1024, 1024, (g, w, h) => {
    seed = 97 + facade.n * 31;
    g.fillStyle = night ? '#000' : '#4b3a33'; g.fillRect(0, 0, w, h);
    if (!night) for (let y = 0; y < h; y += 8) for (let x = -(y / 8 % 2) * 10; x < w; x += 20) {
      const v = 52 + rand() * 34 | 0; g.fillStyle = `rgb(${v + 22},${v},${v - 8})`; g.fillRect(x + 1, y + 1, 18, 6);
    }
    if (!night) for (let i = 0; i < 60; i++) { const x = rand() * w, l = 60 + rand() * 300; g.fillStyle = `rgba(0,0,0,${0.03 + rand() * 0.08})`; g.fillRect(x, rand() * h, 3 + rand() * 22, l); }   // 雨の流れた跡
    seed = 4001 + facade.n * 577;
    for (let f = 0; f < FLOORS; f++) for (let b = 0; b < BAYS; b++) {
      const x = (b + 0.27) * w / BAYS, y = (f + 0.2) * h / FLOORS, ww = 0.46 * w / BAYS, hh = 0.56 * h / FLOORS;
      const on = rand() < 0.42, warm = rand(), level = 0.25 + rand() * 0.75, blind = rand() * 0.6;
      if (!night) { g.fillStyle = '#8b8378'; g.fillRect(x - 6, y - 6, ww + 12, hh + 14); g.fillStyle = '#101214'; g.fillRect(x, y, ww, hh); }
      else if (on) {
        const c = warm > 0.25 ? [255, 176, 96] : [190, 214, 255];
        const a = g.createLinearGradient(0, y, 0, y + hh); a.addColorStop(0, `rgb(${c.map((v) => v * level | 0)})`); a.addColorStop(1, `rgb(${c.map((v) => v * level * 0.45 | 0)})`);
        g.fillStyle = a; g.fillRect(x, y, ww, hh);
        g.fillStyle = `rgba(0,0,0,${0.35 + rand() * 0.3})`; g.fillRect(x, y, ww, hh * blind);     // 下ろした日よけ
      }
      g.fillStyle = night ? '#000' : '#5f5850'; g.fillRect(x + ww / 2 - 2, y, 4, hh); g.fillRect(x, y + hh * 0.48, ww, 4);
    }
  });
}
facade.n = 0;
for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
  facade.n++;
  const deep = 9 + (i * 7 % 3), tall = 15 + (i * 5 + side * 2 + 4) % 4 * 1.6;
  const wall = new THREE.MeshStandardMaterial({ map: facade(false), emissiveMap: facade(true), emissive: 0xffffff, emissiveIntensity: 1.6, roughness: 0.88 });
  const set = side * (5.4 + (i % 2) * 0.35);
  addTo(scene, new THREE.PlaneGeometry(deep, tall).rotateY(-side * Math.PI / 2), wall, set, tall / 2 + 0.12, 4 - i * 10.2);
  addTo(scene, new THREE.BoxGeometry(5, tall, deep + 0.2), matte(0x2a2522, 0.95), set + side * 2.52, tall / 2 + 0.1, 4 - i * 10.2);
  addTo(scene, new THREE.BoxGeometry(0.35, 0.3, deep + 0.3), matte(0x4c453e, 0.9), set - side * 0.12, tall + 0.1, 4 - i * 10.2);   // 屋上の縁
}
facade.n++;                                                          // 突き当たりの建物。遠くが空だけだと、路地の長さが感じられない
addTo(scene, new THREE.PlaneGeometry(16, 13), new THREE.MeshStandardMaterial({ map: facade(false), emissiveMap: facade(true), emissive: 0xffffff, emissiveIntensity: 1.6, roughness: 0.88 }), 0, 6.5, -38);
for (const side of [-1, 1]) {                                        // 歩道と縁石
  const slab = new THREE.MeshStandardMaterial({ color: 0x4a4947, roughness: 0.55, bumpMap: grit, bumpScale: 2 });
  addTo(scene, new THREE.BoxGeometry(2, 0.14, 60), slab, side * 4.6, 0.07, -14);
  addTo(scene, new THREE.BoxGeometry(0.16, 0.16, 60), matte(0x77736c, 0.6), side * 3.62, 0.08, -14);
}
// 街灯：柱と、下を向いた器具。光る面はaddLampが作る。影を落とすのは、手前の2つだけ
const iron = matte(0x1b1d20, 0.45, 0.8), bulbs = [];
[[-3.95, 1.5, true], [3.95, -7, true], [-3.95, -15.5, false], [3.95, -24, false]].forEach(([x, z, shadow]) => {
  const inward = -Math.sign(x);
  addTo(scene, new THREE.CylinderGeometry(0.05, 0.085, 4.6, 16), iron, x, 2.44, z);
  addTo(scene, new THREE.CylinderGeometry(0.14, 0.17, 0.4, 20), iron, x, 0.34, z);
  addTo(scene, new THREE.CylinderGeometry(0.035, 0.035, 0.95, 12).rotateZ(Math.PI / 2), iron, x + inward * 0.45, 4.7, z);
  addTo(scene, new THREE.CylinderGeometry(0.1, 0.27, 0.2, 24, 1, true), Object.assign(iron.clone(), { side: THREE.DoubleSide }), x + inward * 0.9, 4.62, z);
  bulbs.push(addLamp({ at: [x + inward * 0.9, 4.54, z], aim: [x + inward * 0.901, 0, z], w: 0.3, h: 0.3, power: 300, color: 0xffb46b, near: 0.3, reach: 12, shadow }));
});
// 看板：光る面そのものが光源になる。色の違う光を1〜2か所だけ置くと、街灯の色が引き立つ
const sign = (text, x, y, z, turnY, w, h, ink, back) => {
  const face = canvasTexture(512, Math.round(512 * h / w), (g, W, H) => {
    g.fillStyle = back; g.fillRect(0, 0, W, H); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `bold ${H * 0.62 | 0}px sans-serif`; g.fillText(text, W / 2, H * 0.53, W * 0.88);
  });
  addTo(scene, new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.16), iron, x, y, z).rotation.y = turnY;
  const lit = addTo(scene, new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: face, emissiveIntensity: 5 }), x + Math.sin(turnY) * 0.085, y, z + Math.cos(turnY) * 0.085);
  lit.rotation.y = turnY;
};
sign('CAFE', 4.6, 3.1, -4.4, -0.35, 1.5, 0.5, '#e6fbff', '#0a6f86');
sign('BOOKS', -4.95, 3.3, -8.6, 0.5, 1.7, 0.5, '#fff1d6', '#a3281f');
const cafe = addLamp({ at: [5.3, 1.75, -5.2], aim: [3, 1.75, -5.2], w: 2.6, h: 1.9, power: 7, color: 0xffcf96, shadow: false, shown: false });
// 店の窓。光る面を白い板のまま見せず、中の様子（吊り下げた明かり・棚・人のいるカウンター）を描いた絵にする
const inside = canvasTexture(1024, 750, (g, w, h) => {
  seed = 61;
  const back = g.createLinearGradient(0, 0, 0, h); back.addColorStop(0, '#c98a4c'); back.addColorStop(0.55, '#8a5429'); back.addColorStop(1, '#3a2010');
  g.fillStyle = back; g.fillRect(0, 0, w, h);
  for (let row = 0; row < 3; row++) {
    g.fillStyle = '#3b2212'; g.fillRect(w * 0.06, h * (0.3 + row * 0.13), w * 0.52, 9);
    for (let x = w * 0.07; x < w * 0.56; x += 16 + rand() * 20) { const t = 26 + rand() * 40; g.fillStyle = `hsl(${rand() * 50 + 10},${30 + rand() * 40}%,${18 + rand() * 40}%)`; g.fillRect(x, h * (0.3 + row * 0.13) - t, 9 + rand() * 9, t); }
  }
  g.fillStyle = '#24140b'; g.fillRect(0, h * 0.76, w, h * 0.24);
  for (const [x, s] of [[0.66, 1], [0.82, 0.93]]) { g.fillStyle = '#1c1210'; g.beginPath(); g.arc(w * x, h * 0.47, 34 * s, 0, 7); g.fill(); g.beginPath(); g.ellipse(w * x, h * 0.72, 72 * s, 132 * s, 0, 0, 7); g.fill(); }
  for (const x of [0.2, 0.5, 0.8]) { const a = g.createRadialGradient(w * x, h * 0.17, 0, w * x, h * 0.17, 170); a.addColorStop(0, '#fff6df'); a.addColorStop(0.12, '#ffdc9a'); a.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = a; g.fillRect(0, 0, w, h); }
  g.fillStyle = '#17110d'; for (const x of [0, 0.325, 0.66, 0.985]) g.fillRect(w * x, 0, w * 0.016, h); g.fillRect(0, 0, w, 14); g.fillRect(0, h - 26, w, 26);
});
addTo(scene, new THREE.PlaneGeometry(2.6, 1.9).rotateY(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.1, emissive: 0xffffff, emissiveMap: inside, emissiveIntensity: 2.2 }), 5.3, 1.75, -5.2);
const cafeSign = addLamp({ at: [4.5, 3.1, -4.2], aim: [2.9, 0, -1.2], w: 1.5, h: 0.5, power: 9, color: 0x37c9e8, shadow: false, shown: false });
for (const [x, z, s, r] of [[-4.35, -1.4, 0.55, 0.3], [-4.7, -2.0, 0.7, -0.2], [-4.45, -1.6, 0.42, 0.8]])   // 積んだ箱（x, z, 大きさ, 向き）
  addTo(scene, new THREE.BoxGeometry(s, s * 0.8, s), matte(0x7a5a3a, 0.85), x, 0.14 + s * 0.4 + (s < 0.5 ? 0.44 : 0), z).rotation.y = r;
scene.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) o.castShadow = o.receiveShadow = true; });

setView({ r: 9, theta: -0.12, phi: 1.44, minR: 4, maxR: 14, minPhi: 1.1, maxPhi: 1.5, drift: 0 });
view.target.set(0.6, 1.9, -4);
listen(params, (p) => {
  wetness.value = p.wet;
  bulbs.forEach((b) => b.set(300 * p.lamp)); cafe.set(7); cafeSign.set(9);
  updateSurroundings({ center: [0, 2.2, -4] });
  adaptPass.uniforms.uAuto.value = 0.25;                              // 夜は暗いままに見せる。自動露出を強く掛けると、曇った昼になる
  finalPass.uniforms.uExposure.value = p.exposure;
});
onFrame.push((t, dt, real) => { placeCamera(real); mirror.update(); });

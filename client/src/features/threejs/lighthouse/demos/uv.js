// ---- 塔の外側を、1枚の画像に描く ----
moving = false;                                          // 値や視点が変わったときだけ、描き直す
const WIDE = 1536, TALL = 1024;
const skin = document.createElement('canvas');
skin.width = WIDE;
skin.height = TALL;
const pen = skin.getContext('2d');
pen.setTransform(WIDE, 0, 0, -TALL, 0, TALL);            // 左下を(0, 0)、右上を(1, 1)にして描く
// 四角を塗る。(u, v)は、下の辺の真ん中
function fill(color, u, v, wide, high) {
  pen.fillStyle = color;
  pen.fillRect(u - wide / 2, v, wide, high);
}
for (let i = 0; i < 5; i++) fill(i % 2 ? '#b02a20' : '#f1ece2', 0.5, i / 5, 1, 0.2);
for (const [u, v] of [[0.3, 0.49], [0.64, 0.62], [0.9, 0.46], [0.12, 0.22]]) {   // 窓
  fill('#f7f3ea', u, v, 0.072, 0.17);
  fill('#1a2226', u, v + 0.015, 0.052, 0.14);
  fill('#f7f3ea', u, v + 0.015, 0.005, 0.14);
  fill('#f7f3ea', u, v + 0.081, 0.052, 0.008);
}
for (const [color, edge] of [['#cfc7b8', 0.012], ['#7a4a2c', 0]]) {   // 扉の枠と、扉
  fill(color, 0.5, 0, 0.08 + edge * 2, 0.171);
  pen.beginPath();
  pen.ellipse(0.5, 0.17, 0.04 + edge, 0.06 + edge * 1.5, 0, 0, Math.PI);
  pen.fill();
}
for (let i = 1; i < 10; i++) {                           // 0.1ごとの、薄い線
  fill('rgba(20, 30, 35, 0.2)', i / 10, 0, 0.0014, 1);
  fill('rgba(20, 30, 35, 0.2)', 0.5, i / 10 - 0.001, 1, 0.002);
}

// ---- 塔を、その画像を巻いた円柱に置き換える ----
const HEIGHT = DECK - FOOT, BOTTOM = slim(0), TOP = slim(5);   // 塔の高さと、下と上の半径
for (const part of lighthouse.children) {
  if (part.isGroup || (part.position.y > FOOT && part.position.y < DECK)) part.visible = false;
}
const wrap = new THREE.CanvasTexture(skin);
wrap.colorSpace = THREE.SRGBColorSpace;
wrap.anisotropy = 8;
const cylinder = new THREE.CylinderGeometry(TOP, BOTTOM, HEIGHT, 96, 1, true);
const outside = new MeshStandardMaterial({ map: wrap, roughness: 0.7 });
put(lighthouse, cylinder, outside, 0, FOOT + HEIGHT / 2, 0);

// ---- 印：塔の面に、縦の線と輪を付ける ----
const upright = onTower(0, FOOT + HEIGHT / 2);           // 塔の傾きに合わせた入れ物
put(upright, box(0.018, Math.hypot(HEIGHT, BOTTOM - TOP), 0.012), paint.iron, 0, 0, 0);
const belt = put(lighthouse, hoop(1, 0.018), paint.iron, 0, 0, 0);
const pin = new THREE.Object3D();
lighthouse.add(pin);

// ---- 画像そのものを、枠の左（幅の狭い枠では上）に置く ----
document.body.insertAdjacentHTML('beforeend', `
  <style>
    #flat, #flat > *, .dot, .dot span { position: absolute; }
    #flat, .dot { font: 12px/1.6 system-ui, sans-serif; color: #20282b; white-space: nowrap; }
    #flat { box-shadow: 0 0 0 1px rgba(28, 42, 48, 0.4); text-align: center; }
    #flat .rule { background: #1c2a30; }
    #flat .above { bottom: calc(100% + 9px); }
    #flat .below { top: calc(100% + 9px); }
    #flat .middle { left: 50%; transform: translateX(-50%); }
    #flat .side { right: calc(100% + 7px); top: 50%; transform: translateY(-50%); }
    .dot { width: 10px; height: 10px; margin: -5px; border-radius: 50%; background: #f0b93c;
      box-shadow: 0 0 0 2px #1c2a30, 0 0 0 4px #fff; pointer-events: none; }
    .dot span { left: 14px; bottom: 12px; padding: 1px 8px; border-radius: 8px;
      background: rgba(255, 255, 255, 0.92); font-variant-numeric: tabular-nums; }
    .dot.turned span { left: auto; right: 14px; }
    .dot.under span { bottom: auto; top: 12px; }
  </style>
  <div id="flat">
    <span class="above" style="left:0">(0, 1)</span><b class="above middle">画像</b>
    <span class="above" style="right:0">(1, 1)</span>
    <span class="below" style="left:0">(0, 0)</span><span class="below middle">横（u）→</span>
    <span class="below" style="right:0">(1, 0)</span>
    <span class="side">↑<br>縦<br>（v）</span>
    <div class="rule" id="across" style="left:0; width:100%; height:1px"></div>
    <div class="rule" id="along" style="top:0; height:100%; width:1px"></div>
    <div class="dot" id="flatDot"><span></span></div>
  </div>
  <div class="dot" id="towerDot"><span></span></div>`);
const el = (id) => document.getElementById(id);
Object.assign(skin.style, { left: 0, top: 0, width: '100%', height: '100%' });
el('flat').prepend(skin);                                // 塔に貼った物と同じcanvasを置く

// ---- 枠の形に合わせて、灯台と画像の置き場所を決める ----
const FRONT = 0.35, at = new THREE.Vector3();
function onScreen(point) {                               // 3Dの点が、画面のどこ（px）に写るか
  point.project(camera);
  return [(point.x + 1) / 2 * innerWidth, (1 - point.y) / 2 * innerHeight];
}
function arrange() {
  const upDown = innerWidth < innerHeight * 1.45;        // 幅の足りない枠では、上下に並べる
  Object.assign(view, { r: upDown ? 24.6 : 13.8, theta: FRONT, phi: 1.4 });
  view.target.set(0, upDown ? 4.25 : 2.04, 0);
  camera.fov = 22;
  const half = Math.tan(THREE.MathUtils.degToRad(11)) * camera.aspect;
  // 横に並べるときは、灯台を枠の中央から右へ、幅の4分の1だけずらす
  camera.filmOffset = upDown ? 0 : -0.5 * half * camera.filmGauge;
  camera.updateProjectionMatrix();
  placeCamera();
  camera.updateMatrixWorld();
  // 横に並べるときは、画像の上下の端を、塔の上下の端と同じ高さにそろえる
  const edge = (y, r) => onScreen(at.set(Math.sin(FRONT) * r, y, Math.cos(FRONT) * r))[1];
  const top = upDown ? 30 : edge(DECK, TOP);
  const fit = Math.min(innerHeight * 0.36, (innerWidth - 80) * TALL / WIDE);
  const high = upDown ? fit : edge(FOOT, BOTTOM) - top;
  const wide = high * WIDE / TALL;
  const left = upDown ? (innerWidth - wide) / 2 + 10 : innerWidth * 0.3 - wide / 2;
  const css = { left: `${left}px`, top: `${top}px`, width: `${wide}px`, height: `${high}px` };
  Object.assign(el('flat').style, css);
}
arrange();
window.addEventListener('resize', arrange);
const drawLayers = draw;
draw = () => {
  drawLayers();
  pin.getWorldPosition(at);
  const facing = at.x * (camera.position.x - at.x) + at.z * (camera.position.z - at.z);
  const opacity = facing > 0 ? 1 : 0.35;                 // 塔の裏側へ回ったら、印を薄くする
  const [x, y] = onScreen(at);
  Object.assign(el('towerDot').style, { left: `${x}px`, top: `${y}px`, opacity });
};

listen({ u: 0.5, v: 0.23 }, (p) => {
  const angle = p.u * 2 * Math.PI;                       // 横：0から1で、塔のまわりを1周する
  const r = BOTTOM + (TOP - BOTTOM) * p.v;               // 縦：0が塔の下、1が上。上ほど細い
  pin.position.set(Math.sin(angle) * r, FOOT + HEIGHT * p.v, Math.cos(angle) * r);
  el('flatDot').style.left = `${p.u * 100}%`;            // 画像の上では、左から割合uの所
  el('flatDot').style.bottom = `${p.v * 100}%`;          // 下から割合vの所
  el('along').style.left = `${p.u * 100}%`;
  el('across').style.bottom = `${p.v * 100}%`;
  el('flatDot').classList.toggle('turned', p.u > 0.65);   // 端では、値の文字を内側に置く
  el('flatDot').classList.toggle('under', p.v > 0.8);
  for (const id of ['flatDot', 'towerDot']) {
    el(id).firstChild.textContent = `(${p.u.toFixed(2)}, ${p.v.toFixed(2)})`;
  }
  upright.parent.rotation.y = angle;
  belt.position.y = pin.position.y;
  belt.scale.set(r, 1, r);
  lighthouse.rotation.y = FRONT - angle + (p.u - 0.5) * 1.7;   // 印が見える向きへ、灯台を回す
  redraw();
});

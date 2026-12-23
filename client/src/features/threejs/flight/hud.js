// ---- 計器：3Dの上に重ねた2Dの画面に、毎フレーム描く ----
const hud = document.createElement('canvas');
const pen = hud.getContext('2d');
hud.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
hud.setAttribute('aria-hidden', 'true');
document.body.appendChild(hud);
const FONT = '"SF Mono","Roboto Mono",ui-monospace,Menlo,Consolas,monospace';
const INK = 'rgba(244,250,248,0.96)';
const SOFT = 'rgba(244,250,248,0.72)';
const MINT = '#5ff0cf';
const GLASS = 'rgba(6,18,26,0.5)';
// 前の絵を消し、画面の幅と高さを返す。文字がにじまないよう、画素の細かい画面では2倍で描く
function beginHud() {
  const ratio = Math.min(2, window.devicePixelRatio);
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (hud.width !== Math.round(w * ratio) || hud.height !== Math.round(h * ratio)) {
    hud.width = Math.round(w * ratio);
    hud.height = Math.round(h * ratio);
  }
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  pen.clearRect(0, 0, w, h);
  const small = w < 560;
  // edgeは画面の端との間、wideは縦の計器の幅
  return { w, h, small, edge: small ? 10 : 22, wide: small ? 46 : 62 };
}
function label(text, x, y, size, color = INK, align = 'left', weight = 600) {
  pen.font = `${weight} ${size}px ${FONT}`;
  pen.textAlign = align;
  pen.textBaseline = 'middle';
  pen.fillStyle = color;
  pen.fillText(text, x, y);
}
function box(x, y, w, h, r = 6, color = GLASS) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.roundRect(x, y, w, h, r);
  pen.fill();
}
// 点の並び（x, y, x, y, …）を、線でつなぐ
function line(color, width, ...xy) {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.beginPath();
  for (let i = 0; i < xy.length; i += 2) pen.lineTo(xy[i], xy[i + 1]);
  pen.stroke();
}

// 目盛りが流れる縦の計器。sideが-1なら左の端、1なら右の端に置く
const TICK = 1.7; // 目盛りの1が、何pxか
function tape({ side, title, unit, value, w, h, small, edge, wide }) {
  const tall = Math.min(190, h * 0.42);
  const x = side < 0 ? edge : w - edge - wide;
  const y = h * (small ? 0.63 : 0.54);
  const near = side < 0 ? x : x + wide; // 目盛りを並べる側
  box(x, y - tall / 2, wide, tall);
  pen.save();
  pen.beginPath();
  pen.rect(x, y - tall / 2 + 4, wide, tall - 8);
  pen.clip();
  const reach = tall / 2 / TICK;
  for (let v = Math.max(0, Math.ceil((value - reach) / 20) * 20); v < value + reach; v += 20) {
    const at = y - (v - value) * TICK;
    line(SOFT, 1.2, near, at, near - side * 8, at);
    // 今の値を書く枠と重なる所には、数字を書かない
    if (Math.abs(at - y) > 17) {
      label(String(v), near - side * 13, at, 11, SOFT, side < 0 ? 'left' : 'right');
    }
  }
  pen.restore();
  box(x, y - 15, wide, 30, 5, 'rgba(6,18,26,0.88)');
  pen.strokeStyle = MINT;
  pen.lineWidth = 1.4;
  pen.stroke();
  label(String(Math.round(value)), x + wide - 7, y + 1, small ? 15 : 18, INK, 'right', 700);
  label(title, x, y - tall / 2 - 11, 11);
  label(unit, x + wide, small ? y + tall / 2 + 11 : y - tall / 2 - 11, 11, SOFT, 'right');
}

// 方位。-zの向きを北とし、時計回りに数える
const NAMES = { 0: '北', 45: '北東', 90: '東', 135: '南東', 180: '南', 225: '南西', 270: '西', 315: '北西' };
const wrap = (d) => ((d % 360) + 360) % 360;
const degrees = (heading) => wrap(180 - (heading * 180) / Math.PI);
function compass({ w, small }, heading, target) {
  const wide = Math.min(300, w * 0.42);
  const x = w / 2 - wide / 2;
  const y = 12;
  const now = degrees(heading);
  const scale = wide / 110; // 幅いっぱいで110度
  box(x, y, wide, 30);
  pen.save();
  pen.beginPath();
  pen.rect(x + 4, y, wide - 8, 30);
  pen.clip();
  for (let d = Math.ceil((now - 60) / 15) * 15; d <= now + 60; d += 15) {
    const at = w / 2 + (d - now) * scale;
    const name = NAMES[wrap(d)];
    if (name) label(name, at, y + 12, small ? 11 : 12, name.length > 1 ? SOFT : INK, 'center');
    line(SOFT, 1.2, at, y + 30, at, y + (name ? 22 : 25));
  }
  if (target !== null) {
    // 目標の向き。目盛りの外にあるときは、端に寄せる
    const off = wrap(degrees(target) - now + 180) - 180;
    const at = w / 2 + THREE.MathUtils.clamp(off * scale, -wide / 2 + 12, wide / 2 - 12);
    pen.fillStyle = MINT;
    pen.beginPath();
    pen.moveTo(at, y + 21);
    pen.lineTo(at - 5, y + 29);
    pen.lineTo(at + 5, y + 29);
    pen.fill();
  }
  pen.restore();
  line(MINT, 1.4, w / 2, y + 30, w / 2, y + 37);
}

// 水平儀。機体の印は動かさず、水平線の方を、外の景色と同じ向きに傾ける
function horizon(x, y, f) {
  pen.save();
  pen.translate(x, y);
  pen.beginPath();
  pen.arc(0, 0, 34, 0, 7);
  pen.fillStyle = GLASS;
  pen.fill();
  pen.clip();
  pen.rotate(f.bank);
  pen.translate(0, f.climb * 60);
  pen.fillStyle = 'rgba(95,240,207,0.18)';
  pen.fillRect(-60, 0, 120, 90);
  line(INK, 1.5, -60, 0, 60, 0);
  for (const k of [-2, -1, 1, 2]) line(SOFT, 1, -9, k * 10.5, 9, k * 10.5); // 10度ごとの線
  pen.restore();
  line(MINT, 2, x - 20, y, x - 8, y, x, y + 6, x + 8, y, x + 20, y);
  pen.strokeStyle = SOFT;
  pen.lineWidth = 1.2;
  pen.beginPath();
  pen.arc(x, y, 34, 0, 7);
  pen.stroke();
}

// 島の地図。写し取った高さから1度だけ描いておき、毎フレームは機体と印だけを重ねる
const MAP_SPAN = 7600; // 地図に収める範囲の一辺（m）
let mapImage = null;
function drawMapImage() {
  const n = 160;
  const picture = Object.assign(document.createElement('canvas'), { width: n, height: n });
  const g = picture.getContext('2d');
  const image = g.createImageData(n, n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * MAP_SPAN;
      const z = ((j + 0.5) / n - 0.5) * MAP_SPAN;
      const y = groundAt(x, z);
      const shade = 0.75 + (groundAt(x + 40, z + 40) - y) * 0.006; // 左上から光を当てた陰影
      const land = [150 * shade + y * 0.08, 190 * shade, 140 * shade + y * 0.08, 235];
      const sea = [70, 200, 205, THREE.MathUtils.clamp(150 + y * 6, 0, 150)]; // 浅いほど濃く塗る
      image.data.set(y > 0 ? land : sea, (j * n + i) * 4);
    }
  }
  g.putImageData(image, 0, 0);
  return picture;
}
function map(x, y, size, f, marks) {
  mapImage ??= drawMapImage();
  const at = (v) => (v / MAP_SPAN + 0.5) * size;
  box(x, y, size, size, 8);
  pen.drawImage(mapImage, x, y, size, size);
  marks.forEach(({ p, color, r }) => {
    pen.fillStyle = color;
    pen.beginPath();
    pen.arc(x + at(p.x), y + at(p.z), r, 0, 7);
    pen.fill();
  });
  // 機体の印。地図の外へ出たら、縁で止める
  const inside = (v) => THREE.MathUtils.clamp(at(v), 6, size - 6);
  pen.save();
  pen.translate(x + inside(f.p.x), y + inside(f.p.z));
  pen.rotate(Math.PI - f.heading);
  pen.fillStyle = '#ffffff';
  pen.strokeStyle = 'rgba(6,18,26,0.9)';
  pen.lineWidth = 1.5;
  pen.beginPath();
  pen.moveTo(0, -8);
  pen.lineTo(5, 6);
  pen.lineTo(0, 3);
  pen.lineTo(-5, 6);
  pen.closePath();
  pen.stroke();
  pen.fill();
  pen.restore();
}

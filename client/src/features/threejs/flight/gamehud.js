// ---- ゲームの表示：次の輪の方向・時間・得点・案内 ----
const clock = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const spot = V(0, 0, 0);
// 次の輪の位置。画面の外にあるときは、端に寄せて矢印にする
function marker({ w, h, edge, wide }, ring) {
  const far = flight.p.distanceTo(ring.p);
  if (far < 60) return;
  // projectは、カメラに写る範囲の左右・上下を-1〜1で返す。
  // カメラの後ろにある点は、左右と上下が逆に出る
  spot.copy(ring.p).project(camera);
  const behind = spot.z > 1;
  let x = behind ? -spot.x : spot.x;
  let y = behind ? -spot.y : spot.y;
  const out = behind || Math.abs(x) > 0.86 || Math.abs(y) > 0.72;
  if (out) {
    const reach = 1 - ((edge + wide + 34) / w) * 2; // 左右の計器に重ならない所まで
    const k = Math.min(reach / Math.max(Math.abs(x), 1e-3), 0.5 / Math.max(Math.abs(y), 1e-3));
    x *= k;
    y *= k;
  }
  const px = (x * 0.5 + 0.5) * w;
  const py = (0.5 - y * 0.5) * h;
  pen.save();
  pen.translate(px, py);
  pen.strokeStyle = pen.fillStyle = MINT;
  pen.lineWidth = 2;
  if (out) {
    pen.rotate(Math.atan2(-y * h, x * w));
    pen.beginPath();
    pen.moveTo(12, 0);
    pen.lineTo(-6, -8);
    pen.lineTo(-6, 8);
    pen.fill();
  } else {
    pen.rotate(Math.PI / 4);
    pen.strokeRect(-6, -6, 12, 12);
  }
  pen.restore();
  label(`${Math.round(far)}m`, px, py + 22, 12, MINT, 'center');
}
function notice(text, w, y, size) {
  pen.font = `700 ${size}px ${FONT}`;
  const long = pen.measureText(text).width + 32;
  box(w / 2 - long / 2, y - size, long, size * 2, size, 'rgba(6,18,26,0.7)');
  label(text, w / 2, y + 1, size, MINT, 'center', 700);
}
// 操縦していないときに出す、3行の案内
function guide({ w, small, edge }) {
  const lines = paused
    ? ['止めています', '「動かす」を押すと、飛び始めます']
    : game.state === 'done'
      ? [
          `ゴール ${clock(game.time)}`,
          `${game.score.toLocaleString()}点　最短 ${clock(game.best)}`,
          '画面を押すかスペースキーで、もう一度',
        ]
      : ['自動操縦で飛行中', '画面を押すかスペースキーで始まります', '矢印キーかドラッグで操縦、Shiftで加速'];
  const long = Math.min(400, w - 2 * edge);
  box(w / 2 - long / 2, 64, long, 22 + lines.length * 22, 10, 'rgba(6,18,26,0.72)');
  lines.forEach((text, i) => {
    const size = i === 0 ? (small ? 15 : 18) : small ? 12 : 13;
    label(text, w / 2, 86 + i * 23, size, [INK, MINT, SOFT][i], 'center', i ? 600 : 700);
  });
}
// 指やマウスで押さえている所と、倒した向き
function touchStick() {
  const [x, y] = stick.from;
  pen.strokeStyle = SOFT;
  pen.lineWidth = 1.5;
  pen.beginPath();
  pen.arc(x, y, 44, 0, 7);
  pen.stroke();
  pen.fillStyle = 'rgba(95,240,207,0.55)';
  pen.beginPath();
  pen.arc(x - stick.x * 44, y - stick.y * 44, 16, 0, 7);
  pen.fill();
}
function drawGameHud(f) {
  const area = beginHud();
  const { w, h, small, edge } = area;
  const ring = game.state === 'done' ? null : rings[game.next];
  const playing = game.state === 'play' && !paused;
  if (game.crash > 0) {
    // やり直しの瞬間は、画面を暗くしてつなぐ
    pen.fillStyle = `rgba(6,18,26,${game.crash})`;
    pen.fillRect(0, 0, w, h);
  }
  if (ring) marker(area, ring);
  tape({ ...area, side: -1, title: '速度', unit: 'km/h', value: f.speed * 3.6 });
  tape({ ...area, side: 1, title: '高度', unit: 'm', value: Math.max(0, f.p.y) });
  compass(area, f.heading, ring ? headingTo(f.p, ring.p) : null);
  if (!small) {
    const marks = rings.slice(game.next).map(({ p }, i) => ({ p, color: i ? '#ffbe5c' : MINT, r: i ? 2 : 3.5 }));
    horizon(w / 2, h - 46, f);
    map(w - edge - 104, h - 116, 104, f, marks);
  }
  const size = small ? 17 : 22;
  const card = small ? 84 : 112;
  box(edge - 8, 8, card, 50, 8);
  box(w - edge + 8 - card, 8, card, 50, 8);
  label(clock(game.time), edge, 24, size, INK, 'left', 700);
  label(`輪 ${game.next} / ${rings.length}`, edge, 46, 12, SOFT);
  label(game.score.toLocaleString(), w - edge, 24, size, INK, 'right', 700);
  label('得点', w - edge, 46, 12, SOFT, 'right');
  if (stick.from) touchStick();
  if (playing && game.messageTime > 0) notice(game.message, w, h * 0.25, small ? 14 : 18);
  if (!playing) guide(area);
}

// ---- 灯台の模型：円柱・トーラス・球・箱を組み合わせる ----
const lighthouse = new THREE.Group();                    // 部品をまとめる親。これを動かすと、全部が一緒に動く
scene.add(lighthouse);

// 台座：木の円盤。その上に、石積みの土台を2段
const board = drum(1.52, 1.56, 0.14, 0.03);
{
  const { position: p, uv } = board.attributes;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 1.7, p.getZ(i) / 1.7);   // 木目は、まっすぐに通す
}
put(lighthouse, board, paint.wood, 0, 0.07, 0);
put(lighthouse, drum(1.14, 1.18, 0.2, 0.02, 1.5, 0.8), paint.stone, 0, 0.24, 0);
put(lighthouse, drum(0.94, 0.97, 0.16, 0.02, 1.5, 0.8), paint.stone, 0, 0.42, 0);

// 塔：上へ行くほど細くなる円柱を、赤と白で交互に5つ積む
const FOOT = 0.5, STEP = 0.46;                           // 塔の下端の高さと、1段の高さ
const slim = (i) => 0.72 - 0.062 * i;                    // i段目の下の半径
for (let i = 0; i < 5; i++) {
  put(lighthouse, drum(slim(i + 1), slim(i), STEP, 0.006), i % 2 ? paint.red : paint.white, 0, FOOT + STEP * (i + 0.5), 0);
}
// 見晴らし台：2段の円柱の床に、トーラスの手すりと細い柱
const DECK = FOOT + STEP * 5, RAIL = DECK + 0.14;
put(lighthouse, drum(0.5, 0.43, 0.08, 0.01), paint.white, 0, DECK + 0.04, 0);
put(lighthouse, drum(0.62, 0.6, 0.06, 0.015), paint.white, 0, DECK + 0.11, 0);
put(lighthouse, hoop(0.57, 0.007), paint.iron, 0, RAIL + 0.13, 0);
put(lighthouse, hoop(0.57, 0.013), paint.iron, 0, RAIL + 0.26, 0);
ring(lighthouse, new THREE.CylinderGeometry(0.008, 0.008, 0.26, 10), paint.iron, 20, 0.57, RAIL + 0.13);
// 灯室：ガラスの円柱と窓枠、中に球の明かり。屋根は円錐、てっぺんは球
put(lighthouse, drum(0.33, 0.34, 0.08, 0.01), paint.iron, 0, RAIL + 0.04, 0);
put(lighthouse, new THREE.CylinderGeometry(0.3, 0.3, 0.42, 64, 1, true), paint.glass, 0, RAIL + 0.29, 0);
ring(lighthouse, new THREE.CylinderGeometry(0.011, 0.011, 0.42, 10), paint.iron, 8, 0.3, RAIL + 0.29);
put(lighthouse, hoop(0.3, 0.008), paint.iron, 0, RAIL + 0.29, 0);
put(lighthouse, drum(0.05, 0.08, 0.12, 0.01), paint.brass, 0, RAIL + 0.14, 0);
const lamp = put(lighthouse, new THREE.SphereGeometry(0.12, 48, 32), paint.lamp, 0, RAIL + 0.3, 0);
put(lighthouse, drum(0.37, 0.35, 0.05, 0.012), paint.iron, 0, RAIL + 0.52, 0);
put(lighthouse, drum(0.05, 0.4, 0.34, 0.012), paint.roof, 0, RAIL + 0.71, 0);
put(lighthouse, new THREE.SphereGeometry(0.06, 48, 32), paint.brass, 0, RAIL + 0.93, 0);
put(lighthouse, new THREE.CylinderGeometry(0.004, 0.008, 0.28, 10), paint.iron, 0, RAIL + 1.1, 0);

// 入口と窓：箱と、半分の円柱。塔の面に合わせて、軸のまわりに回して置く
function onTower(turn, y) {
  const spin = new THREE.Group(), wall = new THREE.Group();
  spin.rotation.y = turn;
  wall.position.set(0, y, slim((y - FOOT) / STEP));
  wall.rotation.x = -Math.atan(0.062 / STEP);            // 塔が細くなる分だけ、後ろへ傾ける
  spin.add(wall);
  lighthouse.add(spin);
  return wall;
}
const door = onTower(0.25, FOOT + 0.27);
put(door, box(0.36, 0.5, 0.07), paint.white, 0, 0, 0);
put(door, arch(0.18, 0.07), paint.white, 0, 0.25, 0);
put(door, box(0.27, 0.5, 0.07), paint.wood, 0, 0, 0.008);
put(door, arch(0.135, 0.07), paint.wood, 0, 0.25, 0.008);
put(door, new THREE.SphereGeometry(0.018, 24, 16), paint.brass, 0.09, -0.02, 0.055);
for (const [turn, i] of [[0.25, 2.2], [-0.4, 3.15], [1.3, 1.35], [3.2, 2.6]]) {
  const frame = onTower(turn, FOOT + STEP * i);
  put(frame, box(0.17, 0.26, 0.044), paint.white, 0, 0, 0);
  put(frame, box(0.125, 0.215, 0.044), paint.pane, 0, 0, 0.003);
  put(frame, box(0.012, 0.215, 0.044), paint.white, 0, 0, 0.007);
  put(frame, box(0.125, 0.012, 0.044), paint.white, 0, 0, 0.007);
  put(frame, box(0.21, 0.03, 0.09), paint.white, 0, -0.145, 0);
}

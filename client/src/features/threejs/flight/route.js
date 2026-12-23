// ---- 自動操縦：島を一周する道筋を決め、少し先の点へ向かって翼を傾ける ----
const ROUTE = new THREE.CatmullRomCurve3(
  [
    [3350, 140, -350], [2920, 95, -1250], [2345, 62, -1900], [1450, 60, -2480], [150, 90, -2450],
    [-1250, 110, -1950], [-2420, 100, -1050], [-2650, 90, 300], [-2250, 130, 1450],
    [-1000, 170, 2150], [350, 150, 1950], [1250, 70, 1300], [1900, 38, 750], [2700, 60, 350],
  ].map((p) => V(...p)),
  true,
  'centripetal',
);
const ROUTE_POINTS = ROUTE.getSpacedPoints(400); // 道筋を400等分した点と、その間隔（m）
const ROUTE_STEP = ROUTE.getLength() / 400;
const routePoint = (i) => ROUTE_POINTS[((i % 400) + 400) % 400];
const headingTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
let routeAt = 0; // いま、いちばん近い点の番号
function autopilot(f, dt) {
  const near = (i) => routePoint(i).distanceToSquared(f.p);
  while (near(routeAt + 1) < near(routeAt)) routeAt++;
  // 1.3秒後に通る点へ向ける
  const aim = routePoint(routeAt + Math.round((f.speed * 1.3) / ROUTE_STEP));
  const off = angleBetween(f.heading, headingTo(f.p, aim));
  // 向きのずれを直す分に、道筋そのものの曲がりに必要な分を足す。
  // ずれだけを見ると、曲がり角でいつも外へふくらむ
  const [a, b, c] = [1, 3, 5].map((i) => routePoint(routeAt + i));
  const bend = (angleBetween(headingTo(a, b), headingTo(b, c)) / (2 * ROUTE_STEP)) * f.speed;
  const turn = bend * 0.6 + off * 1.1; // 1秒に曲がりたい角度
  const rise = Math.atan2(aim.y - f.p.y, Math.hypot(aim.x - f.p.x, aim.z - f.p.z));
  const clamp = THREE.MathUtils.clamp;
  steer(
    f,
    {
      bank: clamp(Math.atan((turn * f.speed) / f.gravity), -1.2, 1.2), // その速さで曲がるときに、つり合う傾き
      climb: clamp(rise * 1.3, -0.4, 0.4),
    },
    dt,
  );
}
// 道筋の途中から始める
function startOnRoute(index, f = flight) {
  const a = routePoint(index);
  const b = routePoint(index + 2);
  routeAt = index;
  f.p.copy(a);
  f.heading = headingTo(a, b);
  f.climb = Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z));
  Object.assign(f, { bank: 0, lift: 0.35, speed: 72 });
}

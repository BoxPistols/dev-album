// ---- 飛び方：機体を1つの点とみなし、推力・抗力・揚力・重力で、速さと進む向きを変える。単位はm・秒・kg ----
const CRAFT = {
  mass: 1250, // 重さ
  area: 13.2, // 翼の面積
  thrust: 6400, // 止まっているときの、最大の推力（N）
  liftMax: 1.5, // 揚力係数の限界。これより大きく曲がろうとしても、翼が空気をつかめない
  dragBase: 0.027, // 抗力係数のうち、いつも掛かる分
  dragLift: 0.055, // 抗力係数のうち、揚力係数の2乗に比例する分
};
const AIR = 1.225; // 空気の密度（kg/m³。海面の高さ、15℃のときの標準の値）
const flight = {
  p: V(3400, 260, 200), // 位置
  speed: 72, // 速さ（m/秒）
  climb: 0, // 進む向きの、上下の角度
  heading: Math.PI, // 進む向きの、方角
  bank: 0, // 翼の傾き。左へ傾くと正
  lift: 0.35, // 揚力係数
  power: 0.75, // エンジンの出力（0〜1）
  gravity: 9.8, // 重力加速度
  liftForce: 0, // ここから下は、stepFlightが求めた力の大きさ（N）
  dragForce: 0,
  thrustForce: 0,
};
// 進む向き。headingが0なら+zを向き、増えると左（+x）へ回る
const aheadOf = (f, out = V(0, 0, 0)) =>
  out.set(
    Math.sin(f.heading) * Math.cos(f.climb),
    Math.sin(f.climb),
    Math.cos(f.heading) * Math.cos(f.climb),
  );
const ahead = V(0, 0, 0);
function stepFlight(f, dt) {
  // 力の大きさ。揚力と抗力は、速さの2乗に比例する
  const q = 0.5 * AIR * f.speed ** 2 * CRAFT.area;
  f.liftForce = q * f.lift;
  f.dragForce = q * (CRAFT.dragBase + CRAFT.dragLift * f.lift ** 2);
  f.thrustForce = CRAFT.thrust * f.power * Math.max(0, 1 - f.speed / 150); // プロペラの推力は、速く飛ぶほど小さくなる
  // 進む向きの力で、速さが変わる
  const push = (f.thrustForce - f.dragForce) / CRAFT.mass - f.gravity * Math.sin(f.climb);
  f.speed = Math.max(15, f.speed + push * dt);
  // 進む向きと直角の力で、向きが変わる。翼を傾けると、揚力の横向きの分で曲がる
  const up = (f.liftForce * Math.cos(f.bank)) / CRAFT.mass - f.gravity * Math.cos(f.climb);
  const side = (f.liftForce * Math.sin(f.bank)) / CRAFT.mass;
  f.climb += (up / f.speed) * dt;
  f.heading += (side / (f.speed * Math.cos(f.climb))) * dt;
  f.p.addScaledVector(aheadOf(f, ahead), f.speed * dt);
}

// ---- 近づけ方：delay秒で、残りの差の約63％を縮める。1秒に描く回数が変わっても、同じ速さで近づく ----
const ease = (now, goal, delay, dt) =>
  now + (goal - now) * (1 - Math.exp(-dt / Math.max(delay, 1e-3)));
// 2つの向きの差（-πからπまで）。向きは1周すると元に戻るので、近い方から回るようにする
const angleBetween = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const easeAngle = (now, goal, delay, dt) => ease(now, now + angleBetween(now, goal), delay, dt);

// ---- 操縦の助け：ほしい上昇の角度と翼の傾きを渡すと、必要な揚力係数を逆算して近づける ----
function steer(f, want, dt) {
  f.bank = ease(f.bank, want.bank, 0.33, dt);
  const turn = (want.climb - f.climb) * 1.7; // 1秒に変えたい、上下の角度
  const force = CRAFT.mass * (turn * f.speed + f.gravity * Math.cos(f.climb)); // そのために要る、上向きの力
  const q = 0.5 * AIR * f.speed ** 2 * CRAFT.area;
  const need = force / (Math.max(0.35, Math.cos(f.bank)) * q); // 傾けた分だけ、余計に要る
  f.lift = ease(f.lift, THREE.MathUtils.clamp(need, -0.6, CRAFT.liftMax), 0.14, dt);
}

// ---- 機体の姿勢：進む向きに、迎え角（翼と空気の流れの角度）と傾きを足す ----
const LIFT_PER_RADIAN = 5.2; // 迎え角が1ラジアン増えたときに、揚力係数が増える量
let lastBank = 0;
function posePlane(f, dt) {
  const attack = (f.lift - 0.25) / LIFT_PER_RADIAN;
  plane.position.copy(f.p);
  plane.rotation.set(-(f.climb + attack), f.heading, -f.bank, 'YXZ'); // 向き → 上下 → 傾きの順に回す
  // 舵は、いま曲げようとしている量に合わせて動かす
  const clamp = THREE.MathUtils.clamp;
  const roll = dt > 0 ? clamp(((f.bank - lastBank) / dt) * 0.7, -1, 1) : 0;
  lastBank = f.bank;
  poseControls({ pitch: clamp((f.lift - 0.35) * 0.9, -1, 1), roll: -roll, yaw: roll * 0.4 }, f.power, dt);
  plane.updateMatrixWorld();
}

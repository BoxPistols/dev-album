// ---- カメラ：後ろから追う（chase）・操縦席から見る（cockpit）・通り過ぎるのを見送る（flyby） ----
// 動きを減らす設定では、揺れ・傾き・画角の変化を付けない
const CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const rig = {
  mode: 'chase',
  distance: 13, // 機体との距離（m）
  height: 2.8, // 機体より、どれだけ上から見るか（m）
  delay: 0.35, // 向きの変化に、何秒遅れて付いていくか
  heading: 0, // 遅れて付いていく、向き・上下の角度・傾き
  climb: 0,
  bank: 0,
  fov: 50,
  ready: false,
  shown: '', // 前のフレームで使った見方
  shot: V(0, 0, 0), // flybyで、カメラを置いた場所と、次に置き直すまでの秒数
  shotTime: 0,
  side: 1,
};
// 毎フレーム作り捨てずに、使い回すベクトル
const eye = V(0, 0, 0);
const look = V(0, 0, 0);
const up = V(0, 1, 0);
const back = V(0, 0, 0);

// 土台にあるドラッグ・矢印キー・ホイールの操作を、機体の周りの回り込みと、距離の倍率に読み替える
const LEVEL = Math.PI / 2;
Object.assign(view, { minR: 0.6, maxR: 4, maxPhi: 2.1, drift: 0 });
setView({ r: 1, theta: 0, phi: LEVEL });
canvas.setAttribute(
  'aria-label',
  '3Dの飛行機と島。矢印キーで機体の周りを回り込み、プラスとマイナスのキーで近づく・離れる',
);

// 後ろから追う。遅らせるのは、位置ではなく向き。位置を遅らせると、速い機体ほど置いていかれる
function chase(f, dt) {
  const r = rig;
  r.heading = easeAngle(r.heading, f.heading, r.delay, dt);
  r.climb = ease(r.climb, f.climb, r.delay, dt);
  r.bank = ease(r.bank, f.bank, r.delay * 0.7, dt);
  const a = r.heading + eased.theta;
  const b = r.climb + eased.phi - LEVEL;
  back.set(-Math.sin(a) * Math.cos(b), -Math.sin(b), -Math.cos(a) * Math.cos(b));
  eye.copy(f.p).addScaledVector(back, r.distance * eased.r);
  eye.y += r.height * eased.r;
  look.copy(f.p).addScaledVector(back, -14); // 機体より、少し先を見る
  look.y += r.height * 0.35;
  // 旋回では、カメラも少しだけ傾ける
  const lean = CALM ? 0 : r.bank * 0.35;
  up.set(-Math.sin(lean) * back.z, Math.cos(lean), Math.sin(lean) * back.x);
  return 50 + (CALM ? 0 : THREE.MathUtils.clamp((f.speed - 60) * 0.22, 0, 14)); // 速いほど、画角を広げる
}
// 1秒に曲がる角度（ラジアン）
const turnRate = (f) => (f.liftForce * Math.sin(f.bank)) / (CRAFT.mass * f.speed);
// 操縦席から見る。機体から見た位置を、世界の位置に直す
function cockpit(f, dt, t) {
  plane.localToWorld(eye.set(0, 1.0, -0.26));
  plane.localToWorld(look.set(0, 0.9, 20));
  up.set(0, 1, 0).applyQuaternion(plane.quaternion);
  updateGauges({ ...f, height: f.p.y, turn: turnRate(f) * 4, time: t });
  return 66;
}
// 通り過ぎるのを見送る。2.2秒後に通る所のすぐ横に、カメラを置いて待つ
function flyby(f, dt) {
  const r = rig;
  r.shotTime -= dt;
  if (r.shotTime <= 0 || r.shot.distanceTo(f.p) > 420) {
    r.shotTime = 5.5;
    r.side = -r.side;
    aheadOf({ heading: f.heading + turnRate(f) * 1.1, climb: f.climb }, back); // 曲がり続ける分を見込む
    r.shot.copy(f.p).addScaledVector(back, f.speed * 2.2);
    r.shot.x += back.z * r.side * 16;
    r.shot.y += 2;
    r.shot.z -= back.x * r.side * 16;
  }
  eye.copy(r.shot);
  look.copy(f.p);
  up.set(0, 1, 0);
  return THREE.MathUtils.clamp(1100 / eye.distanceTo(look), 9, 55); // 遠いほど、望遠にする
}

// realは、止めている間も進む時間。止めたまま見回せるようにする
function placeRig(f, dt, t, real = dt) {
  const r = rig;
  for (const key in eased) eased[key] = ease(eased[key], view[key], 0.11, real);
  const cut = !r.ready || r.shown !== r.mode; // 始めと、見方を替えた瞬間は、遅れを付けずに合わせる
  if (cut) {
    Object.assign(r, { heading: f.heading, climb: f.climb, bank: f.bank, shotTime: 0 });
    Object.assign(r, { ready: true, shown: r.mode });
  }
  const fov = { chase, cockpit, flyby }[r.mode](f, dt, t);
  if (!CALM && r.mode !== 'flyby') {
    // 速いときと、きつく曲がるときに、小さく揺らす
    const shake = 0.012 * smooth(f.speed, 70, 120) + 0.03 * smooth(f.lift, 1.1, 1.5);
    eye.x += Math.sin(t * 31) * shake;
    eye.y += Math.sin(t * 37 + 1) * shake;
    eye.z += Math.sin(t * 29 + 2) * shake;
  }
  if (r.mode !== 'cockpit') eye.y = Math.max(eye.y, groundAt(eye.x, eye.z) + 3, 2.5); // 地面と海に、もぐらない
  r.fov = cut ? fov : ease(r.fov, fov, r.mode === 'chase' ? 0.5 : 0.02, real);
  if (Math.abs(camera.fov - r.fov) > 0.01) {
    camera.fov = r.fov;
    camera.updateProjectionMatrix();
  }
  pilot.visible = r.mode !== 'cockpit'; // 自分の目の位置からは、自分の頭を描かない
  camera.up.copy(up);
  camera.position.copy(eye);
  camera.lookAt(look);
  camera.updateMatrixWorld();
}

// ---- 昼・夕方・夜：光の色・高さ・強さを変えて、同じ灯台を照らす ----
moving = false;
Object.assign(view, { r: 11.5, theta: 0.62, phi: 1.2 });
view.target.set(0, 1.95, 0);
camera.fov = 31;
camera.updateProjectionMatrix();
placeCamera();
floor.scale.set(2.2, 1, 2.2);                            // 灯の明かりが届く所まで、床を広げる
paint.pane.emissive.set(0xffa544);

// ---- 灯の明かり：点光源を、灯室の光る玉のすぐ上に置く ----
const glow = new THREE.PointLight(0xffb866, 0);
glow.castShadow = true;
glow.shadow.mapSize.set(1024, 1024);
glow.shadow.radius = 16;                                 // 1枚ごとの影の縁も、少しぼかす
Object.assign(glow.shadow, { bias: -0.002, normalBias: 0.01 });
Object.assign(glow.shadow.camera, { near: 0.05, far: 22 });
lighthouse.add(glow);
lamp.castShadow = false;                                 // 玉が、下への光を遮らないようにする
onLayer.push((n) => {                                    // 光の出る点をずらし、影の縁をぼかす
  const up = spread(n, 0) * 2 - 1, a = spread(n, 1) * 2 * Math.PI;
  const side = Math.sqrt(1 - up * up);
  glow.position.set(Math.cos(a) * side, up, Math.sin(a) * side).multiplyScalar(0.03);
  glow.position.y += lamp.position.y + 0.14;             // 玉の高さでは、見晴らし台に遮られる
});

// ---- 主役の照明を小さくして、影の縁をはっきりさせる。届く光の量は変えない ----
const { panel, light: beam, color } = LAMPS[0], SMALL = 0.4;
panel.scale.setScalar(SMALL);
LAMPS[0].size *= SMALL;
LAMPS[0].power /= SMALL ** 2;
// 縁のはっきりした影では、台座の足もとに光のすき間が見える。影のずらし（bias）を切って、ふさぐ
for (const each of [...LAMPS, dome]) {
  Object.assign(each.light.shadow, { bias: 0, normalBias: 0 });
}

// ---- 昼・夕方・夜：主役の光（太陽か月）の色と高さ、部屋の色、露出 ----
const HOURS = [
  { sun: [1, 0.93, 0.84], high: 47, tint: [0.36, 0.39, 0.43], exposure: 0.8 },
  { sun: [1.25, 0.66, 0.28], high: 18, tint: [0.3, 0.37, 0.58], exposure: 1.05 },
  { sun: [0.55, 0.7, 1], high: 48, tint: [0.13, 0.17, 0.25], exposure: 1.25 },
];
let lit = '';
function light(values) {
  const [r, g, b, wallR, wallG, wallB, high, exposure, key, rim, walls, flame] = values;
  glow.intensity = flame;                                // カンデラ
  glow.shadow.autoUpdate = flame > 0;                    // 消えている間は、影を計算しない
  paint.lamp.emissiveIntensity = flame * 0.6;            // 玉と窓も、灯と一緒に明るくする
  paint.pane.emissiveIntensity = flame / 30;
  const others = values.slice(0, -1).join();
  if (others === lit) return redraw();                   // 灯だけの変化なら、映り込みはそのまま
  lit = others;

  color.setRGB(r, g, b);
  beam.color.copy(color);
  const across = Math.hypot(6.5, 4.5), far = panel.position.length(), up = high * Math.PI / 180;
  panel.position.set(-6.5 / across * Math.cos(up), Math.sin(up), 4.5 / across * Math.cos(up));
  panel.position.multiplyScalar(far);                    // 方角と遠さはそのまま、高さを変える
  panel.lookAt(0, 0, 0);
  panel.updateMatrixWorld();
  ROOM.setRGB(wallR, wallG, wallB);
  dome.light.color.copy(ROOM);
  renderer.toneMappingExposure = exposure;
  relight({ key, rim, room: walls });
}

// ---- 選んだ値へ、少しずつ近づける。「止める」が押されているときは、すぐに切り替える ----
const params = { hour: 0, key: 1.6, rim: 0.8, walls: 0.8, flame: 0 };
let now = null, goal = null, last = 0;
listen(params, ({ hour, key, rim, walls, flame }) => {
  const { sun, high, tint, exposure } = HOURS[hour];
  goal = [...sun, ...tint, high, exposure, key, rim, walls, flame];
});
onFrame.push(() => {
  const rate = 1 - Math.exp(-4 * (clock - last));
  last = clock;
  if (now === goal) { moving = false; return; }
  const close = !now || paused || now.every((value, i) => Math.abs(goal[i] - value) < 0.01);
  now = close ? goal : now.map((value, i) => value + (goal[i] - value) * rate);
  moving = !close;
  light(now);
});

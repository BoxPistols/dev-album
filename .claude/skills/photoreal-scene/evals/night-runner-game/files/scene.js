// 夜の路地を走るゲーム（three.js r160のグローバル版で動く）。←→で列を移り、箱をよけて硬貨を取る。Enterで最初から
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.style.margin = '0';
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101830);
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 3.4, 6);
camera.lookAt(0, 1, -6);
scene.add(new THREE.AmbientLight(0xffffff, 1.2));
const light = new THREE.DirectionalLight(0xffffff, 1.2);
light.position.set(3, 10, 5);
scene.add(light);

// 道と建物
const road = new THREE.Mesh(new THREE.PlaneGeometry(7, 120), new THREE.MeshLambertMaterial({ color: 0x333333 }));
road.rotation.x = -Math.PI / 2; road.position.z = -50;
scene.add(road);
const houses = [];
for (let i = 0; i < 16; i++) {
  const side = i % 2 ? 1 : -1, tall = 8 + (i * 7) % 5;
  const house = new THREE.Mesh(new THREE.BoxGeometry(5, tall, 9), new THREE.MeshLambertMaterial({ color: [0x7a4a3a, 0x4a5a7a, 0x6a6a4a][i % 3] }));
  house.position.set(side * 6.2, tall / 2, -Math.floor(i / 2) * 10);
  scene.add(house); houses.push(house);
}
// 走る人
const runner = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.7, 0.5), new THREE.MeshLambertMaterial({ color: 0xff8800 }));
scene.add(runner);

// ゲームの決まり。列は-1・0・1、速さは時間とともに上がる
const LANE = 2, HIT = 0.9;
const game = { lane: 0, x: 0, distance: 0, score: 0, over: false, items: [] };
function order(n) { return (Math.imul(n + 1, 2654435761) >>> 0) / 4294967296; }   // 毎回同じ並びになる
function restart() {
  game.items.forEach((item) => scene.remove(item.mesh));
  Object.assign(game, { lane: 0, x: 0, distance: 0, score: 0, over: false, items: [] });
  for (let n = 0; n < 60; n++) {
    const box = order(n) < 0.55, lane = Math.floor(order(n + 100) * 3) - 1;
    const mesh = box
      ? new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 1), new THREE.MeshLambertMaterial({ color: 0xaa3333 }))
      : new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.1, 24).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xffdd00 }));
    scene.add(mesh);
    game.items.push({ box, lane, at: 18 + n * 7, mesh, taken: false });
  }
}
restart();
const label = document.createElement('div');
label.style.cssText = 'position:fixed;left:16px;top:12px;color:#fff;font:bold 20px sans-serif';
document.body.appendChild(label);
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') game.lane = Math.max(-1, game.lane - 1);
  if (e.key === 'ArrowRight') game.lane = Math.min(1, game.lane + 1);
  if (e.key === 'Enter') restart();
});
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
let last = null;
function animate(ms) {
  const dt = last === null ? 0 : Math.min(0.05, (ms - last) / 1000); last = ms;
  if (!game.over) {
    game.distance += (7 + game.distance * 0.01) * dt;
    game.x += (game.lane * LANE - game.x) * Math.min(1, dt * 12);
    for (const item of game.items) {
      const gap = item.at - game.distance;
      if (!item.taken && Math.abs(gap) < HIT && Math.abs(item.lane * LANE - game.x) < HIT) {
        if (item.box) game.over = true; else { item.taken = true; game.score += 10; }
      }
    }
  }
  for (const item of game.items) {
    item.mesh.position.set(item.lane * LANE, item.box ? 0.55 : 1, game.distance - item.at);
    item.mesh.visible = !item.taken && item.mesh.position.z > -90 && item.mesh.position.z < 8;
    if (!item.box) item.mesh.rotation.y = ms / 400;
  }
  houses.forEach((house, i) => { house.position.z = ((-Math.floor(i / 2) * 10 + game.distance) % 80 + 80) % 80 - 70; });
  runner.position.set(game.x, 0.85 + Math.abs(Math.sin(game.distance * 1.6)) * 0.12, 0);
  label.textContent = `${game.score}点  ${Math.floor(game.distance)}m${game.over ? '  おわり（Enterで最初から）' : ''}`;
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
window.game = game;   // 確かめるとき用

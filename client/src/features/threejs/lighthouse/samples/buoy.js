// 場面・カメラ・レンダラー
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe0d2be);
scene.fog = new THREE.Fog(0xe0d2be, 5, 15);      // 水面の遠くを、空の色に溶かす
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
camera.position.set(2.6, 1.9, 5.4);
camera.lookAt(0, 0.45, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
document.body.appendChild(renderer.domElement);

// 光：空と海からのやわらかい光と、影を落とす太陽
scene.add(new THREE.HemisphereLight(0xeaf4fa, 0x4f7f88, 2.4));
const sun = new THREE.DirectionalLight(0xffd9a8, 2);
sun.position.set(-3.4, 2, -5);                   // 奥から低く照らすと、波の面が光る
sun.castShadow = true;
sun.shadow.radius = 6;
sun.shadow.blurSamples = 16;
sun.shadow.bias = -0.0002;
scene.add(sun);

// 水面：網の点を、1枚描くごとに動かす
const water = new THREE.Mesh(
  new THREE.PlaneGeometry(20, 20, 120, 120).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0x1b5a68, roughness: 0.15 })
);
water.receiveShadow = true;
// 場所(x, z)と時刻tから、波の高さを決める。向きと細かさの違う波を足し合わせる
const wave = (x, z, t) =>
  0.08 * Math.sin(1.1 * x + 0.5 * z + 1.3 * t) +
  0.03 * Math.sin(2.3 * z - 1.2 * x + 2.1 * t) +
  0.014 * Math.sin(4.7 * x + 3.1 * z - 3.2 * t) +
  0.01 * Math.sin(7.9 * z - 4.8 * x + 4.4 * t) +
  0.007 * Math.sin(9.2 * x + 5.8 * z + 5.6 * t);

// 浮き：円柱の胴に、円錐と球を載せる
const buoy = new THREE.Group();
const paint = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.45 });
const body = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 0.5, 48), paint(0xb02a20));
const tower = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.9, 48), paint(0xf1ece2));
const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 16), paint(0xffd27a));
tower.position.y = 0.7;
lamp.position.y = 1.2;
lamp.material.emissive.set(0xffa53a);
buoy.add(body, tower, lamp);
buoy.children.forEach((part) => { part.castShadow = part.receiveShadow = true; });
scene.add(water, buoy);

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();              // 始めてからの秒数
  const points = water.geometry.attributes.position;
  for (let i = 0; i < points.count; i++) {
    points.setY(i, wave(points.getX(i), points.getZ(i), t));
  }
  points.needsUpdate = true;                     // 書き換えた高さを、GPUへ送り直す
  water.geometry.computeVertexNormals();         // 面の向きも計算し直す

  buoy.position.y = wave(0, 0, t);               // 水面と同じ式で、上下に動く
  buoy.rotation.z = 0.12 * Math.sin(1.3 * t);    // 約5秒で1往復、左右にゆれる
  lamp.material.emissiveIntensity = 1.5 + 1.5 * Math.sin(3 * t);
  renderer.render(scene, camera);
}
animate();

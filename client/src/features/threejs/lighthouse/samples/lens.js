// 画角と、手前の杭がほぼ同じ大きさに写る距離
const fov = 75;                                  // 画角（度）。20にすると、奥の灯台が近く見える
const distance = 1.7 / Math.tan(THREE.MathUtils.degToRad(fov / 2));

// 場面・カメラ・レンダラー
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xccd6d6);
scene.fog = new THREE.Fog(0xccd6d6, distance + 6, distance + 36);
const camera = new THREE.PerspectiveCamera(fov, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 1.5, distance);           // 桟橋の真ん中から、奥をまっすぐ見る
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
document.body.appendChild(renderer.domElement);

// 光：空と床からのやわらかい光と、影を落とす太陽
scene.add(new THREE.HemisphereLight(0xeaf2f6, 0x9aa5a6, 2));
const sun = new THREE.DirectionalLight(0xfff0dc, 3);
sun.position.set(-3, 5, 3);
sun.castShadow = true;
sun.shadow.radius = 6;
sun.shadow.blurSamples = 16;
sun.shadow.bias = -0.0002;
sun.shadow.mapSize.set(2048, 2048);
// 影を撮る範囲：幅は桟橋の奥まで広げる。奥行き（far）は場面が入る長さにとどめ、細かく見分ける
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 40 });
scene.add(sun);

// 部品を1つ作って、場面に置く
function add(geometry, color, x, y, z) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
}
add(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), 0xb7c4c8, 0, 0, 0);

// 桟橋：同じ板を0.4ずつ、同じ大きさの杭を2ずつ離して、奥へ並べる
for (let z = 0; z >= -14; z -= 0.4) {
  add(new THREE.BoxGeometry(2, 0.1, 0.35), 0xa58763, 0, 0.15, z);
}
for (let z = 0; z >= -12; z -= 2) {
  const color = z === 0 ? 0xb02a20 : 0xf1ece2;
  add(new THREE.CylinderGeometry(0.14, 0.14, 1.4, 48), color, -1.15, 0.7, z);
  add(new THREE.CylinderGeometry(0.14, 0.14, 1.4, 48), color, 1.15, 0.7, z);
}

// 桟橋の先の灯台
add(new THREE.CylinderGeometry(0.55, 0.8, 3, 64), 0xf1ece2, 0, 1.5, -16);
add(new THREE.CylinderGeometry(0.4, 0.4, 0.6, 64), 0x24292d, 0, 3.3, -16);
add(new THREE.ConeGeometry(0.65, 0.7, 64), 0xb02a20, 0, 3.95, -16);

renderer.render(scene, camera);

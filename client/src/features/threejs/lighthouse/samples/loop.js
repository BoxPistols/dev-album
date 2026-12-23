// 場面・カメラ・レンダラー
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xccd6d6);
scene.fog = new THREE.Fog(0xccd6d6, 7, 20);      // 床の遠くを、背景の色に溶かす
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
camera.position.set(3.4, 2.8, 5.2);
camera.lookAt(0, 0.8, 0);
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
scene.add(sun);

// 床と立方体
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0xb7c4c8, roughness: 1 })
);
floor.receiveShadow = true;
const cube = new THREE.Mesh(
  new THREE.BoxGeometry(1, 1, 1),
  new THREE.MeshStandardMaterial({ color: 0xb02a20, roughness: 0.4 })
);
cube.position.y = 1;
cube.castShadow = true;
scene.add(floor, cube);

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);       // 次に画面を描き換えるときに、もう一度呼んでもらう
  const delta = clock.getDelta();       // 前の1枚から経過した秒数
  cube.rotation.x += 0.6 * delta;       // 1秒に0.6ラジアン（約34度）
  cube.rotation.y += 0.9 * delta;
  renderer.render(scene, camera);
}
animate();

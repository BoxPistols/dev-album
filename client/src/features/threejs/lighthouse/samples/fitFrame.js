// 場面・カメラ・レンダラー
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xccd6d6);
scene.fog = new THREE.Fog(0xccd6d6, 7, 20);      // 床の遠くを、背景の色に溶かす
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);   // 縦横比は、下で枠に合わせる
camera.position.set(0, 1.9, 4.6);                // ボールの丸さが分かるように、正面から見る
camera.lookAt(0, 0.82, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;

// 光：空と床からのやわらかい光と、影を落とす太陽
scene.add(new THREE.HemisphereLight(0xeaf2f6, 0x9aa5a6, 2));
const sun = new THREE.DirectionalLight(0xfff0dc, 3);
sun.position.set(-3, 5, 3);
sun.castShadow = true;
sun.shadow.radius = 6;
sun.shadow.blurSamples = 16;
sun.shadow.bias = -0.0002;
scene.add(sun);

// 床の上に、木箱・小さな塔・ボールを置く
function add(parent, geometry, color, x, y, z) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
}
add(scene, new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), 0xb7c4c8, 0, 0, 0);
add(scene, new THREE.BoxGeometry(0.8, 0.8, 0.8).rotateY(0.5), 0xa06f42, -1.5, 0.4, -0.4);
add(scene, new THREE.CylinderGeometry(0.24, 0.36, 1.7, 48), 0xdcd6ca, 1.45, 0.85, -0.6);
add(scene, new THREE.ConeGeometry(0.34, 0.36, 48), 0xb02a20, 1.45, 1.88, -0.6);
const ball = new THREE.Group();
ball.position.set(0, 0.75, 0);
ball.rotation.set(0.5, 0.3, -0.35);
scene.add(ball);
for (let i = 0; i < 6; i++) {                    // 縦に6つに分けた球を、赤と白で交互に塗る
  const slice = new THREE.SphereGeometry(0.75, 16, 48, i * Math.PI / 3, Math.PI / 3);
  add(ball, slice, i % 2 ? 0xb02a20 : 0xdcd6ca, 0, 0, 0);
}

// 枠：resizeを付けた箱。右下の角を左右にドラッグすると、幅が変わる
const frame = document.createElement('div');
frame.style.cssText = `width: 70%; max-width: 100%; height: 92vh;
  resize: horizontal; overflow: hidden`;
document.body.appendChild(frame);
frame.appendChild(renderer.domElement);
renderer.domElement.style.cssText = 'display: block; width: 100%; height: 100%';

const observer = new ResizeObserver(([entry]) => {   // 枠の大きさが変わるたびに、呼ばれる
  const { width, height } = entry.contentRect;   // 枠の内側の大きさ
  if (width === 0 || height === 0) return;       // 隠れている間は、計算しない
  renderer.setSize(width, height, false);        // 描く画素の数を合わせる
  camera.aspect = width / height;                // 写す範囲の縦横比を合わせる
  camera.updateProjectionMatrix();               // 変えた値を、カメラの計算に反映する
  renderer.render(scene, camera);                // 大きさを変えると絵が消えるので、すぐに描く
});
observer.observe(frame);

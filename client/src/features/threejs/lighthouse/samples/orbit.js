import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// 場面・カメラ・レンダラー
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xccd6d6);
scene.fog = new THREE.Fog(0xccd6d6, 7, 20);      // 床の遠くを、背景の色に溶かす
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
camera.position.set(2.4, 2.1, 4);                // 向きは、下のcontrolsが決める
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

// 床と、小さな灯台（塔・見晴らし台・灯・屋根・扉）
function add(geometry, color, x, y, z) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
}
add(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), 0xb7c4c8, 0, 0, 0);
add(new THREE.CylinderGeometry(0.32, 0.5, 1.5, 64), 0xdcd6ca, 0, 0.75, 0);
add(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 64), 0xb02a20, 0, 1.54, 0);
add(new THREE.CylinderGeometry(0.2, 0.2, 0.28, 32), 0xf2c46a, 0, 1.72, 0);
add(new THREE.ConeGeometry(0.32, 0.3, 64), 0xb02a20, 0, 2.01, 0);
add(new THREE.BoxGeometry(0.26, 0.5, 0.1).rotateX(-0.12), 0x6a4a30, 0, 0.24, 0.45);

// 視点の操作：動かすカメラと、操作を受け取る要素を渡す
const canvas = renderer.domElement;
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 1, 0);                    // 回る中心
controls.enableDamping = true;                   // 手を離した後も、少し回って止まる
controls.maxPolarAngle = Math.PI / 2;            // 真横まで。床の下へは回らない
// ページの中に置くとき：指の縦の動きと、1回押すまでのホイールは、ページの移動に使う
canvas.style.touchAction = 'pan-y';
controls.enableZoom = false;
canvas.addEventListener('pointerdown', () => { controls.enableZoom = true; });
canvas.addEventListener('pointerleave', () => { controls.enableZoom = false; });

function animate() {
  requestAnimationFrame(animate);
  controls.update();                             // 慣性の分を、1枚ごとに進める
  renderer.render(scene, camera);
}
animate();

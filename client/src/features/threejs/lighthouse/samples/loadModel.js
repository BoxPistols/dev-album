import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// 場面・カメラ・レンダラー
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xccd6d6);
scene.fog = new THREE.Fog(0xccd6d6, 8, 22);      // 床の遠くを、背景の色に溶かす
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
camera.position.set(3.9, 3, 6.1);                // 家の全体が入る所まで、離れて見る
camera.lookAt(0, 1.05, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.45;
document.body.appendChild(renderer.domElement);

// 光：金属に映り込む部屋の画像と、影を落とす太陽
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
const sun = new THREE.DirectionalLight(0xfff0dc, 5);
sun.position.set(-3, 5, 3);
sun.castShadow = true;
sun.shadow.radius = 6;
sun.shadow.blurSamples = 16;
sun.shadow.bias = -0.0002;
scene.add(sun);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0xb7c4c8, roughness: 1 })
);
floor.receiveShadow = true;
scene.add(floor);

// 模型を読み込み、影と動きを付ける
let mixer = null;                                // 動きを進める道具。読み終わるまでは空
async function loadHouse() {
  const gltf = await new GLTFLoader().loadAsync('/models/keeper-house.glb');
  const house = gltf.scene;                      // 部品をまとめた入れ物
  house.traverse((part) => {                     // 中の部品を、1つずつたどる
    if (!part.isMesh) return;
    part.castShadow = true;
    part.receiveShadow = true;
  });
  scene.add(house);
  mixer = new THREE.AnimationMixer(house);
  for (const clip of gltf.animations) mixer.clipAction(clip).play();
}
loadHouse().catch((error) => {                   // 読めなかったときは、理由を文で出す
  const note = document.createElement('p');
  note.textContent = '模型を読み込めませんでした: ' + error.message;
  note.style.cssText = 'position: fixed; padding: 8px; font: 14px system-ui; background: #fffe';
  document.body.prepend(note);
});

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  if (mixer) mixer.update(delta);                // 経過した秒数だけ、動きを進める
  renderer.render(scene, camera);
}
animate();

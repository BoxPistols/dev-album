import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// 場面・カメラ・レンダラー
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xccd6d6);
scene.fog = new THREE.Fog(0xccd6d6, 7, 20);      // 床の遠くを、背景の色に溶かす
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
camera.position.set(2.3, 1.7, 2.4);
camera.lookAt(0, 0.66, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;      // 照明の強い映り込みを、白くつぶさない
renderer.toneMappingExposure = 0.45;
document.body.appendChild(renderer.domElement);

// 映り込む部屋：照明のある部屋を1回だけ撮り、場面を囲む画像にする
const pmrem = new THREE.PMREMGenerator(renderer);
const room = pmrem.fromScene(new RoomEnvironment(renderer), 0.04);
scene.environment = room.texture;                // この行を消すと、金属が黒くなる

// 光：影を落とす太陽。空と床からの光は、部屋の画像が受け持つ
const sun = new THREE.DirectionalLight(0xfff0dc, 5);
sun.position.set(-3, 5, 3);
sun.castShadow = true;
sun.shadow.radius = 6;
sun.shadow.blurSamples = 16;
sun.shadow.bias = -0.0002;
scene.add(sun);

// 鐘：断面の線（軸からの距離と、高さ）を、軸のまわりに1周させる
const outline = new THREE.SplineCurve([
  new THREE.Vector2(0.58, 0),
  new THREE.Vector2(0.62, 0.04),
  new THREE.Vector2(0.5, 0.2),
  new THREE.Vector2(0.4, 0.5),
  new THREE.Vector2(0.34, 0.76),
  new THREE.Vector2(0.14, 0.93),
  new THREE.Vector2(0.05, 1.05),
]);
const bell = new THREE.Mesh(
  new THREE.LatheGeometry(outline.getPoints(80), 96),
  new THREE.MeshStandardMaterial({
    color: 0xd8a648,
    metalness: 1,                                // 金属は1、それ以外は0
    roughness: 0.2,                              // 0は鏡のよう、1はつや消し
  })
);
const handle = new THREE.Mesh(
  new THREE.SphereGeometry(0.11, 48, 32).scale(1, 1.7, 1),
  new THREE.MeshStandardMaterial({ color: 0x5a3a26, metalness: 0, roughness: 0.35 })
);
handle.position.y = 1.21;
bell.castShadow = true;
handle.castShadow = true;

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0xb7c4c8, roughness: 1 })
);
floor.receiveShadow = true;
scene.add(floor, bell, handle);
renderer.render(scene, camera);

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// 準備：日が沈んだ後の場面・カメラ・レンダラー・空と月の光
const far = innerWidth > 560 ? 1 : 2;    // 縦長の枠では、2倍の遠さから見る
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x14283a);
scene.fog = new THREE.Fog(0x14283a, 5 * far, 13 * far);
const camera = new THREE.PerspectiveCamera(16, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 1.45 * far, 4.6 * far);  // 画角を狭くして離れると、端の傾きが目立たない
camera.lookAt(0, 0.49, 0);
const renderer = new THREE.WebGLRenderer();
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);
const moon = new THREE.DirectionalLight(0xd4e2ff, 2);
moon.position.set(-3, 3, 2.5);
scene.add(moon, new THREE.HemisphereLight(0x9fc0dc, 0x4a4540, 1));

// 床と、ランタン：赤い台と屋根、4本の柱、自分で光る球と、まわりを照らす光
const gray = new THREE.MeshStandardMaterial({ color: 0x7c888c, roughness: 1 });
const red = new THREE.MeshStandardMaterial({ color: 0xb02a20, roughness: 0.4 });
const iron = new THREE.MeshStandardMaterial({ color: 0x6b7880, roughness: 0.6 });
function addPart(shape, material, x, y, z = 0) {
  const part = new THREE.Mesh(shape, material);
  part.position.set(x, y, z);
  part.castShadow = part.receiveShadow = true;
  scene.add(part);
}
function addLantern(x, brightness) {
  addPart(new THREE.CylinderGeometry(0.24, 0.28, 0.14, 64), red, x, 0.07);
  addPart(new THREE.CylinderGeometry(0.07, 0.29, 0.18, 64), red, x, 0.87);
  for (const turn of [0.5, 2.07, 3.64, 5.21]) {
    const bar = new THREE.CylinderGeometry(0.013, 0.013, 0.66, 16);
    addPart(bar, iron, x + 0.22 * Math.cos(turn), 0.46, 0.22 * Math.sin(turn));
  }
  const shine = new THREE.MeshStandardMaterial({
    color: 0x000000,                     // まわりの光では明るくならない
    emissive: 0xffc58a,
    emissiveIntensity: brightness,       // 自分で光る強さ。1を超えてもよい
  });
  addPart(new THREE.SphereGeometry(0.12, 48, 32), shine, x, 0.44);
  const light = new THREE.PointLight(0xffb870, brightness * 0.4);
  light.position.set(x, 0.44, 0);
  light.castShadow = true;
  light.shadow.camera.near = 0.15;       // 光を包む球の影は落とさない
  light.shadow.radius = 5;
  scene.add(light);
}
addPart(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), gray, 0, 0);
addLantern(-0.8, 1);                     // しきい値の1に届かないので、にじまない
addLantern(0, 3);
addLantern(0.8, 9);

// 後処理：描いた絵を、上から順にパスへ通す
const target = new THREE.WebGLRenderTarget(1, 1, {
  type: THREE.HalfFloatType,             // 1を超える明るさを残す
  samples: 4,                            // 輪郭の段をなめらかにする
});
const composer = new EffectComposer(renderer, target);
composer.addPass(new RenderPass(scene, camera));   // 場面を描く
// にじみ：渡す値は、大きさ（下のsetSizeで決まる）・強さ・広がり・しきい値
composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.4, 0.4, 1));
composer.addPass(new OutputPass());                // トーンマッピングをかけ、画面用の値に直す
composer.setSize(innerWidth, innerHeight);
composer.render();

// 場面・カメラ・レンダラー
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xccd6d6);
scene.fog = new THREE.Fog(0xccd6d6, 7, 20);      // 床の遠くを、背景の色に溶かす
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
// 幅の狭い画面では、離れて収める
camera.position.set(0, 1.95, 3.9).multiplyScalar(Math.max(1, 1.75 / camera.aspect));
camera.lookAt(0, 0.48, 0);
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

// 形：かっこの中の数で、大きさと細かさを決める
const boxShape = new THREE.BoxGeometry(0.9, 0.9, 0.9);      // 幅・高さ・奥行き
const ballShape = new THREE.SphereGeometry(0.45, 48, 24);   // 半径・横の分割・縦の分割
// 円柱：上の半径・下の半径・高さ・周りの分割
const pillarShape = new THREE.CylinderGeometry(0.3, 0.4, 1.3, 48);
const coneShape = new THREE.ConeGeometry(0.5, 1.1, 48);     // 底の半径・高さ・周りの分割
// 輪：輪の半径・管の半径・管の断面の分割・輪の分割
const ringShape = new THREE.TorusGeometry(0.36, 0.13, 24, 72);

// 物（Mesh）= 形 + 材質。形の原点は真ん中にあるので、高さの半分だけ持ち上げると床に載る
const paint = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
const box = new THREE.Mesh(boxShape, paint(0xa06f42));
box.position.set(-1.45, 0.45, -0.35);
box.rotation.y = 0.9;
const ball = new THREE.Mesh(ballShape, paint(0xb02a20));
ball.position.set(-0.55, 0.45, 0.6);
const pillar = new THREE.Mesh(pillarShape, paint(0xdfd9cc));
pillar.position.set(0, 0.65, -0.75);
const cone = new THREE.Mesh(coneShape, paint(0x5d6b70));
cone.position.set(1.45, 0.55, -0.45);
const ring = new THREE.Mesh(ringShape, paint(0xc9963c));
ring.position.set(0.7, 0.49, 0.5);
ring.rotation.y = -0.4;

const shapes = new THREE.Group();
shapes.add(box, ball, pillar, cone, ring);
shapes.children.forEach((shape) => { shape.castShadow = shape.receiveShadow = true; });
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0xb7c4c8, roughness: 1 })
);
floor.receiveShadow = true;
scene.add(floor, shapes);
renderer.render(scene, camera);

// 場面・カメラ・レンダラー
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xccd6d6);
scene.fog = new THREE.Fog(0xccd6d6, 7, 20);      // 床の遠くを、背景の色に溶かす
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
camera.position.set(3.4, 2.8, 5.2);
camera.lookAt(0, 1.05, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);

// 床と、小さな灯台、浮き玉
const paint = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0xb7c4c8, roughness: 1 })
);
const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.54, 1.8, 96), paint(0xe6dfd2));
tower.position.y = 0.9;
const band = new THREE.Mesh(new THREE.CylinderGeometry(0.424, 0.484, 0.6, 96), paint(0xb02a20));
band.position.y = 0.9;
const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.46, 0.09, 96), paint(0xe6dfd2));
deck.position.y = 1.84;
const room = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.32, 96), paint(0x3a4347));
room.position.y = 2.04;
const roof = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.42, 96), paint(0xb02a20));
roof.position.y = 2.41;
const ball = new THREE.Mesh(new THREE.SphereGeometry(0.36, 96, 48), paint(0xb02a20));
ball.position.set(0.95, 0.36, 0.75);
scene.add(floor, tower, band, deck, room, roof, ball);

// 1. 空と床からの光。上を向いた面ほど空の色、下を向いた面ほど床の色に照らす
const sky = new THREE.HemisphereLight(0xeaf2f6, 0x9aa5a6, 2);   // 0にすると、影の側が黒くなる
scene.add(sky);

// 2. 太陽。向きのある光が当たると、明るい側と暗い側ができて、丸みが見える
const sun = new THREE.DirectionalLight(0xfff0dc, 3);     // 0にすると、丸みが消える
sun.position.set(-3, 5, 3);                              // 5を2にすると、影が2.5倍に伸びる
scene.add(sun);

// 3. 影。レンダラー・光・落とす物・受ける物の4か所で切り替え、影を撮る範囲を決める
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;            // 縁をなめらかにぼかせる種類の影
sun.castShadow = true;                                   // falseにすると、床から浮いて見える
for (const part of [tower, deck, room, roof, ball]) part.castShadow = true;
floor.receiveShadow = true;
const range = 5;                                         // 50にすると、影がぼけて、ほぼ消える
Object.assign(sun.shadow.camera, { left: -range, right: range, top: range, bottom: -range });
sun.shadow.mapSize.set(512, 512);
sun.shadow.radius = 6;                                   // 12にすると、影の縁が広くぼける
sun.shadow.blurSamples = 16;                             // 4にすると、ぼけに段が見える
sun.shadow.bias = -0.0002;                               // 0にすると、塔の足もとに影がにじむ

renderer.render(scene, camera);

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

// 1. 絵を描く：れんがを、1段おきに半分ずらして4段積む
const paper = document.createElement('canvas');
paper.width = paper.height = 512;
const pen = paper.getContext('2d');
pen.fillStyle = '#cbbfae';                       // 先に、目地の色で塗りつぶす
pen.fillRect(0, 0, 512, 512);
const colors = [
  '#9f4b36', '#8a3c2c', '#ab5a41', '#96452f', '#a24f3a', '#843627', '#9a4833', '#b0624a',
];
for (let row = 0; row < 4; row++) {
  for (let i = 0; i < 3; i++) {
    const x = i * 256 - (row % 2) * 128;
    pen.fillStyle = colors[row * 2 + (i % 2)];   // 左右の端で切れるれんがは、同じ色にする
    pen.fillRect(x + 6, row * 128 + 6, 244, 116);
  }
}
for (let i = 0; i < 6000; i++) {                 // 細かい点を散らして、焼き物のざらつきを出す
  pen.fillStyle = i % 2 ? 'rgba(40, 15, 10, 0.12)' : 'rgba(255, 225, 205, 0.1)';
  pen.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
}

// 2. 絵を画像（texture）にする
const bricks = new THREE.CanvasTexture(paper);
bricks.colorSpace = THREE.SRGBColorSpace;        // 色の画像だと伝える
bricks.wrapS = THREE.RepeatWrapping;             // 横に並べて、繰り返す
bricks.wrapT = THREE.RepeatWrapping;             // 縦も同じ
bricks.repeat.set(2, 2);                         // 1つの面に、横2枚・縦2枚
bricks.anisotropy = 8;                           // 斜めから見ても、ぼやけにくくする

// 3. 材質のmapに渡す
const cube = new THREE.Mesh(
  new THREE.BoxGeometry(1.8, 1.8, 1.8),
  new THREE.MeshStandardMaterial({ map: bricks, roughness: 0.9 })
);
cube.position.y = 0.9;
cube.castShadow = true;
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0xb7c4c8, roughness: 1 })
);
floor.receiveShadow = true;
scene.add(floor, cube);

renderer.render(scene, camera);

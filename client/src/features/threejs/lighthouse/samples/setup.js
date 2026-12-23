// 場面とカメラ
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xccd6d6);
scene.fog = new THREE.Fog(0xccd6d6, 7, 20);      // 床の遠くを、背景の色に溶かす
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
camera.position.set(3.4, 2.8, 5.2);
camera.lookAt(0, 1.2, 0);

// レンダラー：行の右に、その行を消したときの見え方を書いた
const renderer = new THREE.WebGLRenderer({
  antialias: true,                                      // 輪と綱の縁が、階段の形になる
});
renderer.setPixelRatio(Math.min(2, devicePixelRatio));  // 画素の細かい画面で、ぼやける
renderer.setSize(innerWidth, innerHeight);              // 300×150画素の、粗い絵になる
renderer.shadowMap.enabled = true;                      // 影が消え、柱が床から浮いて見える
renderer.shadowMap.type = THREE.VSMShadowMap;           // 影の縁のぼけに、段が見える
renderer.toneMapping = THREE.ACESFilmicToneMapping;     // 白い帯が明るくなり、赤がくすむ
renderer.toneMappingExposure = 0.8;                     // 1に戻り、浮き輪と床が明るくなる
renderer.outputColorSpace = THREE.SRGBColorSpace;       // 変わらない（最初からこの値）
document.body.appendChild(renderer.domElement);         // 絵が、ページに出てこない

// 光：空と床からのやわらかい光と、影を落とす太陽
scene.add(new THREE.HemisphereLight(0xeaf2f6, 0x9aa5a6, 2));
const sun = new THREE.DirectionalLight(0xfff0dc, 3);
sun.position.set(-3, 5, 3);
sun.castShadow = true;
sun.shadow.radius = 6;
sun.shadow.blurSamples = 16;
sun.shadow.bias = -0.0002;
scene.add(sun);

// 床と柱
const paint = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.45 });
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0xb7c4c8, roughness: 1 })
);
const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.6, 0.3), paint(0x8d6e52));
post.position.y = 1.3;
floor.receiveShadow = post.receiveShadow = true;

// 浮き輪：赤い輪に、白い帯を4本巻き、細い綱を回す
const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.2, 48, 128), paint(0xb02a20));
ring.position.set(0, 1.5, 0.36);
ring.add(new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.014, 12, 128), paint(0xf1ece2)));
for (let i = 0; i < 4; i++) {
  const arc = new THREE.TorusGeometry(0.72, 0.215, 48, 32, 0.42);      // 輪の一部だけの形
  const band = new THREE.Mesh(arc, paint(0xf1ece2));
  band.rotation.z = i * Math.PI / 2 + 0.57;
  ring.add(band);
}
post.castShadow = true;
ring.traverse((part) => { part.castShadow = true; });
scene.add(floor, post, ring);
renderer.render(scene, camera);

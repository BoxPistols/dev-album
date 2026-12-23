// 場面・カメラ・レンダラー
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xccd6d6);
scene.fog = new THREE.Fog(0xccd6d6, 7, 20);      // 床の遠くを、背景の色に溶かす
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
// 3つが横に並んで見えるように、正面寄りに置く。幅の狭い枠では、3つとも入る所まで離す
camera.position.set(1.1, 2.2, 4.6).multiplyScalar(Math.max(1, 1.4 / camera.aspect));
camera.lookAt(0, 0.52, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
const canvas = renderer.domElement;
document.body.appendChild(canvas);

// 光：空と床からのやわらかい光と、影を落とす太陽
scene.add(new THREE.HemisphereLight(0xeaf2f6, 0x9aa5a6, 2));
const sun = new THREE.DirectionalLight(0xfff0dc, 3);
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

// 浮きを3つ並べる。断面の線を、軸のまわりに1周させた形
const outline = new THREE.Path();
outline.moveTo(0, 0).lineTo(0.38, 0);
outline.quadraticCurveTo(0.46, 0, 0.46, 0.08).lineTo(0.46, 0.32);
outline.quadraticCurveTo(0.46, 0.42, 0.39, 0.5).lineTo(0.1, 1.08);
outline.quadraticCurveTo(0.04, 1.18, 0, 1.18);
const shape = new THREE.LatheGeometry(outline.getPoints(12), 64);
const buoys = [-1.3, 0, 1.3].map((x) => {
  const material = new THREE.MeshStandardMaterial({ color: 0xb02a20, roughness: 0.4 });
  const buoy = new THREE.Mesh(shape, material);
  buoy.position.x = x;
  buoy.castShadow = true;
  scene.add(buoy);
  return buoy;
});

// マウスや指が動くたびに、触れている浮きを調べる
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
function pick(event) {
  // 1. 枠の中の位置を、左端と上端を0、右端と下端を1とした割合で求める
  const frame = canvas.getBoundingClientRect();
  const across = (event.clientX - frame.left) / frame.width;
  const down = (event.clientY - frame.top) / frame.height;
  // 2. 割合を、中央が0、右端と上端が1、左端と下端が-1の座標に直す
  pointer.set(across * 2 - 1, 1 - down * 2);
  // 3. カメラからその点へ光線を伸ばし、当たった物を近い順に受け取る
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(buoys);
  // 4. いちばん手前の浮きだけ、色と大きさを変える
  for (const buoy of buoys) {
    const touched = hits.length > 0 && hits[0].object === buoy;
    buoy.material.color.set(touched ? 0xf0b93c : 0xb02a20);
    buoy.scale.setScalar(touched ? 1.15 : 1);
  }
  renderer.render(scene, camera);
}
canvas.addEventListener('pointermove', pick);
canvas.addEventListener('pointerdown', pick);    // 指で触れたとき
renderer.render(scene, camera);

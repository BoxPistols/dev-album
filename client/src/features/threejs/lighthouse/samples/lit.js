// 場面・カメラ・レンダラー
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xccd6d6);
scene.fog = new THREE.Fog(0xccd6d6, 7, 20);      // 床の遠くを、背景の色に溶かす
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
camera.position.set(3.4, 2.8, 5.2);              // 1. 右上の手前へ動かし、
camera.lookAt(0, 0.8, 0);                        //    立方体の上のほうへ向ける
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;               // 影を計算する
renderer.shadowMap.type = THREE.VSMShadowMap;    // 縁をぼかせる種類の影を使う
document.body.appendChild(renderer.domElement);

// 2. 光：空と床からのやわらかい光と、影を落とす太陽
scene.add(new THREE.HemisphereLight(0xeaf2f6, 0x9aa5a6, 2));
const sun = new THREE.DirectionalLight(0xfff0dc, 3);
sun.position.set(-3, 5, 3);
sun.castShadow = true;
sun.shadow.radius = 6;                           // 影の縁をぼかす幅
sun.shadow.blurSamples = 16;                     // ぼかすときに調べる点の数
sun.shadow.bias = -0.0002;                       // 床に出る、余分な筋やにじみを防ぐ
scene.add(sun);

// 3. 床と影：床は影を受け、立方体は影を落とす
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0xb7c4c8, roughness: 1 })
);
floor.receiveShadow = true;
const cube = new THREE.Mesh(
  new THREE.BoxGeometry(1, 1, 1),
  new THREE.MeshStandardMaterial({ color: 0xb02a20, roughness: 0.4 })
);
cube.position.y = 0.5;                           // 中心を0.5だけ上げると、底が床に着く
cube.castShadow = true;
scene.add(floor, cube);

renderer.render(scene, camera);

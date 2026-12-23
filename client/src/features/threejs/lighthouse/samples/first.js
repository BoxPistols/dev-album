// 場面：描く物を入れる入れ物
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xccd6d6);

// カメラ：画角は35度。原点から手前へ5だけ下がって、奥を見る
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 0, 5);

// レンダラー：絵を描く係。絵が入るcanvasを作るので、ページに置く
const renderer = new THREE.WebGLRenderer({ antialias: true });   // 輪郭の段をなめらかにする
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);

// 立方体：形と材質を組み合わせて1つの物（Mesh）にし、場面に足す
const shape = new THREE.BoxGeometry(1, 1, 1);                      // 一辺が1の箱
const material = new THREE.MeshBasicMaterial({ color: 0xb02a20 }); // 光が無くても見える材質
const cube = new THREE.Mesh(shape, material);
scene.add(cube);

// 描く：この行を実行したときの場面が、1枚の絵になる
renderer.render(scene, camera);

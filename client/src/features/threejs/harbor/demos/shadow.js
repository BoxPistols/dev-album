// ---- 組み立て：影の設定を変えて、縁の細かさ・縞・ずれを見比べる ----
setFloor(BASE_Y);
// 影の画像には、ふつう裏の面だけを描く。縞の出方が分かるように、この海底は表の面も描く
const seabed = new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: 0.95, shadowSide: THREE.DoubleSide,
});
const terrain = buildTerrain(seabed);
paintByDepth(terrain.geometry);
scene.add(terrain, buildSides());
sun.intensity = 4;
sun.shadow.normalBias = 0;                 // biasの効き目だけを見るために、もう1つの調整は切る
scene.traverse(({ material }) => {         // 影の側を濃くするために、環境光を弱める
  if (material && 'envMapIntensity' in material) material.envMapIntensity = 0.55;
});

// ---- 影を撮る範囲：太陽の光に沿った直方体。模型と、床に落ちた影が収まる大きさにする ----
const eye = sun.shadow.camera;
Object.assign(eye, { left: -6.7, right: 6.7, top: 3, bottom: -5.8, near: 3.8, far: 16.6 });
eye.updateProjectionMatrix();

// ---- 範囲を見せる：直方体の12本の辺を細い管で描き、影を撮るカメラと同じ位置・向きに置く ----
const range = new THREE.Group();
range.matrixAutoUpdate = false;
range.matrix = eye.matrixWorld;
scene.add(range);
const wide = eye.right - eye.left, high = eye.top - eye.bottom, long = eye.far - eye.near;
const middle = new THREE.Vector3(0, (eye.top + eye.bottom) / 2, -(eye.near + eye.far) / 2);
const box = new THREE.EdgesGeometry(new THREE.BoxGeometry(wide, high, long));
const orange = new THREE.MeshBasicMaterial({ color: 0xc8691c });
const corners = box.attributes.position;
const corner = (k) => new THREE.Vector3().fromBufferAttribute(corners, k).add(middle);
for (let i = 0; i < corners.count; i += 2) {
  const edge = new THREE.LineCurve3(corner(i), corner(i + 1));
  range.add(new THREE.Mesh(new THREE.TubeGeometry(edge, 1, 0.035, 8), orange));
}
// 太陽の側の面には、撮れた影の画像を貼る。太陽に近い所ほど明るく見せる
const photo = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), new THREE.ShaderMaterial({
  side: THREE.DoubleSide, transparent: true, depthWrite: false,
  uniforms: { tDepth: { value: null } },
  vertexShader: `varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `#include <packing>
    uniform sampler2D tDepth;
    varying vec2 vUv;
    void main() {
      float d = unpackRGBAToDepth(texture2D(tDepth, vUv));      // 0が手前の面、1が奥の面
      gl_FragColor = vec4(vec3(1.0 - d), d < 0.999 ? 1.0 : 0.35);
    }`,
}));
photo.position.set(0, middle.y, -eye.near);
range.add(photo);
onFrame.push(() => {
  photo.material.uniforms.tDepth.value = sun.shadow.map && sun.shadow.map.texture;
});

// ---- 値を反映する ----
const NEAR = { r: 4.6, theta: 0.45, phi: 0.72, at: [0.35, -0.2, 0.68] };      // 港の入口と岩礁
const WIDE = { r: 27, theta: 1.2, phi: 1.2, at: [-0.4, -0.9, 0.2] };          // 範囲の全体
const params = { cast: true, helper: false, size: 2048, bias: -12 };
view.minR = 1.5;
let shown = null;
listen(params, ({ cast, helper, size, bias }) => {
  sun.castShadow = cast;
  sun.shadow.bias = bias / 10000;
  if (sun.shadow.mapSize.x !== size) {
    sun.shadow.mapSize.set(size, size);
    if (sun.shadow.map) sun.shadow.map.dispose();
    sun.shadow.map = null;                 // 捨てておくと、次の影は新しい大きさの画像に撮られる
  }
  renderer.shadowMap.needsUpdate = true;
  range.visible = helper;
  photo.visible = cast;
  if (helper === shown) return;
  const { at, ...angles } = helper ? WIDE : NEAR;
  Object.assign(view, angles).target.set(...at);
  view.r *= Math.max(1, 1.2 / camera.aspect);     // 縦長の画面では、横幅が収まるまで離れる
  placeCamera();
  shown = helper;
});

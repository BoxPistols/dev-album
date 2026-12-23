// ---- 用意された形を台に並べ、分割数と、面の向き（法線）の決め方を変える ----
moving = false;                                  // 物が動かないので、止まっている間に描き重ねる
const params = { segments: 12, net: true, pins: false, smooth: true };

// 台に並べる物。makeは、周りの分割数nを受け取って形を作る
const outline = drum(0.5, 0.5, 0.9, 0.08).parameters.points;     // 角を丸めた円柱の、断面の線
const FORMS = [
  { name: '球', color: 0xb02a20, make: (n) => new THREE.SphereGeometry(0.6, n, n / 2) },
  { name: '輪', color: 0xe6dfd2, make: (n) => new THREE.TorusGeometry(0.44, 0.18, n / 2, n) },
  { name: '円柱', color: 0x1f3a40, make: (n) => new THREE.CylinderGeometry(0.5, 0.5, 0.9, n) },
  { name: '角を丸めた円柱', color: 0x1f3a40, make: (n) => new THREE.LatheGeometry(outline, n) },
];

// 三角形の網：3つの角に(1,0,0)(0,1,0)(0,0,1)の印を付ける。辺に近い所ほど、どれか1つが0に近づく
const net = { value: 1 };
function drawNet(shader) {
  shader.uniforms.uNet = net;
  shader.vertexShader = shader.vertexShader.replace('void main() {', `
    attribute vec3 corner;
    varying vec3 vCorner;
    void main() {
      vCorner = corner;`);
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', `
    uniform float uNet;
    varying vec3 vCorner;
    void main() {`).replace('#include <color_fragment>', `#include <color_fragment>
      vec3 rate = fwidth(vCorner);               // 画面の1pxで、印がどれだけ変わるか
      vec3 away = vCorner / rate;                // 3つの辺までの距離（px）
      float line = 1.0 - smoothstep(0.2, 1.1, min(away.x, min(away.y, away.z)));
      float size = 1.0 / max(rate.x, max(rate.y, rate.z));       // 三角形の大きさ（px）
      line *= uNet * smoothstep(0.0, 8.0, size); // 細かい三角形では、線を薄くする
      float ink = max(diffuseColor.r, diffuseColor.g) > 0.1 ? 0.02 : 0.35;     // 線の明るさ
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(ink), line);`);
}

// 法線の針：1本の形を、立てる場所と向きだけ変えて並べる
const needle = new THREE.ConeGeometry(0.01, 0.17, 3).translate(0, 0.085, 0);
const orange = new THREE.MeshBasicMaterial({ color: 0xe0962a });
const grow = new Vector3(), gone = new Vector3();   // 針の大きさと、立てないときの大きさ0
const at = new Vector3(), way = new Vector3(), UP = new Vector3(0, 1, 0);
const lean = new THREE.Quaternion(), pose = new THREE.Matrix4();
function plant(pins, { position, normal }, stride) {
  pins.count = position.count / stride;          // strideは、針1本あたりの頂点の数
  for (let i = 0; i < pins.count; i++) {
    at.set(0, 0, 0);
    for (let k = 0; k < stride; k++) at.add(way.fromBufferAttribute(position, i * stride + k));
    at.divideScalar(stride);                     // 三角形ごとの針は、3つの頂点の真ん中に立てる
    lean.setFromUnitVectors(UP, way.fromBufferAttribute(normal, i * stride));
    // 軸の上でつぶれた三角形は、向きを持たない（長さ0になる）ので、針を立てない
    pins.setMatrixAt(i, pose.compose(at, lean, way.lengthSq() ? grow : gone));
  }
  pins.instanceMatrix.needsUpdate = true;
}

document.head.appendChild(document.createElement('style')).textContent = `
  .tag { position: fixed; left: 0; top: 0; padding: 4px 12px; border-radius: 8px;
    background: #fffc; color: #1f2a2e; font: 12px/1.6 system-ui, sans-serif;
    text-align: center; white-space: nowrap; pointer-events: none }`;
for (const form of FORMS) {
  const material = new MeshStandardMaterial({ color: form.color, roughness: 0.22 });
  material.onBeforeCompile = drawNet;
  form.mesh = put(scene, undefined, material, 0, 0, 0);
  form.pins = new THREE.InstancedMesh(needle, orange, 4200);
  form.pins.frustumCulled = false;
  form.mesh.add(form.pins);
  form.tag = document.body.appendChild(document.createElement('div'));
  form.tag.className = 'tag';
}
FORMS[1].mesh.rotation.y = -0.5;                 // 輪は少し横に向けて、管の丸みを見せる

listen(params, ({ segments, net: lines, pins, smooth }) => {
  net.value = +lines;
  grow.setScalar(limit(0.3 + 9 / segments));     // 分割が細かいほど、針を小さくする
  for (const form of FORMS) {
    const shared = form.make(segments);          // 隣の三角形と、頂点を分け合っている形
    const shape = shared.toNonIndexed();         // 三角形ごとに、頂点を3つずつ別々に持たせた形
    if (!smooth) shape.computeVertexNormals();   // 分け合っていない頂点は、三角形の向きになる
    const numbers = shape.attributes.position.count * 3;
    const corners = Float32Array.from({ length: numbers }, (_, i) => +(i % 9 % 4 === 0));
    shape.setAttribute('corner', new THREE.BufferAttribute(corners, 3));
    shape.computeBoundingBox();
    form.mesh.position.y = -shape.boundingBox.min.y;       // いちばん低い点を、台に付ける
    form.mesh.geometry.dispose();
    form.mesh.geometry = shape;
    form.pins.visible = pins;
    if (pins) plant(form.pins, (smooth ? shared : shape).attributes, smooth ? 1 : 3);
    const triangles = (shared.index.count / 3).toLocaleString();
    form.tag.innerHTML = `<b>${form.name}</b><br>三角形 ${triangles}枚`;
  }
  redraw();
});

// 横長の画面では1列に、縦長の画面では2列に並べる
camera.fov = 20;
camera.updateProjectionMatrix();
function arrange() {
  const tall = camera.aspect < 1.5;
  const fit = (tall ? 0.82 : 2.05) / camera.aspect;  // 1を超えたら、幅が足りない分だけ離れる
  FORMS.forEach(({ mesh }, i) => {
    mesh.position.x = tall ? (i % 2 - 0.5) * 1.75 : (i - 1.5) * 1.52;
    mesh.position.z = tall ? (i < 2 ? -2 : 1.7) : 0;
  });
  Object.assign(view, tall ? { r: 13, phi: 0.95 } : { r: 8.6, phi: 1.2 }, { theta: 0 });
  view.r *= Math.max(1, fit);
  view.target.set(0, tall ? 0 : 0.34, 0);
  placeCamera();
  redraw();
}
arrange();
window.addEventListener('resize', arrange);
onFrame.push(() => {
  for (const { mesh, tag } of FORMS) {           // ラベルは、物の手前の足もとに付ける
    at.set(mesh.position.x, 0, mesh.position.z + 0.6).project(camera);
    const x = (at.x + 1) / 2 * innerWidth, y = (1 - at.y) / 2 * innerHeight;
    tag.style.transform = `translate(-50%, 6px) translate(${x}px, ${y}px)`;
  }
});

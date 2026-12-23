// ---- 左上の表示：1フレームにJavaScriptが使った時間 ----
const params = { count: 20000, gpu: true, additive: true };
const panel = document.createElement('div');
panel.style.cssText = `position: fixed; left: 10px; top: 10px; padding: 6px 12px;
  background: rgba(255, 255, 255, 0.86); border-radius: 8px;
  color: #22333b; font: 12px/1.6 system-ui, sans-serif;`;
panel.textContent = 'JavaScriptの時間を計っています';
document.body.appendChild(panel);
let began = 0, spent = 0, frames = 0;
onFrame.push(() => { began = performance.now(); });   // ほかの処理より先に計り始める
scene.onAfterRender = () => {                         // 描画の命令を出し終えたら止める
  spent += performance.now() - began;
  if (++frames < 30) return;                          // 1回の値は揺れるので、30回を平均する
  const mean = (spent / frames).toFixed(2);
  panel.textContent = `${params.gpu ? 'GPU' : 'CPU'}で計算：JavaScript ${mean}ms / フレーム`;
  spent = frames = 0;
};

// ---- 背景：カメラを囲む球の内側を、上ほど明るい水の色で塗る ----
let seed = 5;
const random = () => {                                // 種を固定した乱数（0〜1）
  seed = seed * 48271 % 2147483647;
  return seed / 2147483647;
};
const BOX = new THREE.Vector3(12, 7, 12);             // 粒を入れる箱（m）。上の面が水面
const BEAMS = Array.from({ length: 14 }, () =>        // 光の筋の、水面での位置（x・z）と太さ
  new THREE.Vector3((random() - 0.5) * 13, (random() - 0.65) * 9, 0.25 + 0.8 * random() ** 2));
const shared = {
  uTime: { value: 0 }, uBox: { value: BOX }, uBeams: { value: BEAMS },
  uLight: { value: new THREE.Vector3(-0.42, 1, -0.3).normalize() },   // 光が来る向き
};
const waterMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: shared,
  vertexShader: `varying vec3 vDir;
    void main() {
      vDir = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `varying vec3 vDir; uniform vec3 uLight;
    void main() {
      vec3 d = normalize(vDir);
      vec3 c = mix(vec3(0.01, 0.06, 0.12), vec3(0.03, 0.23, 0.33), smoothstep(-0.45, 0.1, d.y));
      c = mix(c, vec3(0.18, 0.54, 0.6), smoothstep(0.0, 0.5, d.y));
      c += vec3(0.2, 0.3, 0.28) * pow(max(dot(d, uLight), 0.0), 5.0);
      gl_FragColor = vec4(c, 1.0);
    }`,
});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), waterMat));

// ---- 光の筋：光の向きに沿った細長い板。横の向きは、いつもカメラの側へ向ける ----
const beamMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: shared,
  vertexShader: `uniform vec3 uLight, uBox; uniform float uTime; varying float vSide, vPower;
    void main() {
      vec3 at = modelMatrix[3].xyz;                       // 水面での位置
      vec3 p = at + uLight * (position.y * 14.0 - 3.0);   // 長い辺：水面の上から箱の底まで
      float depth = (at.y - p.y) / uBox.y;                // 水面が0、箱の底が1
      vPower = pow(clamp(1.0 - depth, 0.0, 1.0), 1.6);    // 深いほど弱い
      vPower *= 0.7 + 0.3 * sin(uTime * 0.5 + at.x * 3.0);           // 水面の波で強さが揺れる
      vPower *= smoothstep(1.0, 4.0, distance(p, cameraPosition));   // 目の前の筋は薄くする
      vSide = position.x * 3.0;                           // 短い辺：筋の真ん中が0
      p += normalize(cross(uLight, cameraPosition - p)) * vSide * modelMatrix[0].x;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: `varying float vSide, vPower;
    void main() {
      gl_FragColor = vec4(0.42, 0.72, 0.78, 0.4 * vPower * exp(-2.5 * vSide * vSide));
    }`,
});
const strip = new THREE.PlaneGeometry(1, 1, 1, 14);
BEAMS.forEach(({ x, y: z, z: wide }) => {
  const beam = new THREE.Mesh(strip, beamMat);
  beam.position.set(x, BOX.y / 2, z);
  beam.scale.x = wide;
  beam.frustumCulled = false;           // 形はシェーダーで決まるので、画面の外かを判定させない
  scene.add(beam);
});

// ---- 粒：多めに作っておき、描く数だけを変える ----
const MAX = 100000, grains = new THREE.BufferGeometry();
const start = new Float32Array(MAX * 3).map(random);  // 最初の位置（箱の中の割合。0〜1）
const own = new Float32Array(MAX).map(random);        // 粒ごとの違い（0〜1）
const now = new THREE.BufferAttribute(new Float32Array(MAX * 3), 3);   // CPUで計算した位置
grains.setAttribute('position', new THREE.BufferAttribute(start, 3));
grains.setAttribute('own', new THREE.BufferAttribute(own, 1));
grains.setAttribute('now', now);
const grainMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { ...shared, uGpu: { value: 1 }, uPixels: { value: 1 } },
  vertexShader: `uniform float uTime, uGpu, uPixels;
    uniform vec3 uBox, uLight, uBeams[${BEAMS.length}];
    attribute float own; attribute vec3 now; varying float vLight, vEdge;
    // 時刻から、いまの位置を求める。箱から出た粒は、反対側から入れ直す
    vec3 place() {
      vec3 p = position * uBox + vec3(0.06, -0.03 - 0.06 * own, 0.04) * uTime;
      p.x += 0.15 * sin(uTime * 0.6 + own * 40.0);
      return mod(p, uBox) - uBox * 0.5;
    }
    void main() {
      vec3 p = uGpu > 0.5 ? place() : now;
      vec4 seen = viewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * seen;
      // 遠いほど小さい。5mより手前の粒には、ピントが外れたぼけを足す
      float dist = -seen.z, sharp = (0.012 + 0.02 * own * own) * uPixels / dist;
      float blur = 0.05 * uPixels * max(1.0 / dist - 1.0 / 5.0, 0.0);
      gl_PointSize = clamp(sharp + blur, 1.5, 140.0);
      vEdge = 0.7 * smoothstep(4.0, 30.0, gl_PointSize);
      // 光の来る向きへ水面までさかのぼり、どの筋の中にいるかを調べる
      vec2 from = p.xz + uLight.xz / uLight.y * (uBox.y * 0.5 - p.y);
      vLight = 0.25;
      for (int i = 0; i < ${BEAMS.length}; i++) {
        vec2 d = (from - uBeams[i].xy) / uBeams[i].z;
        vLight += exp(-2.5 * dot(d, d));
      }
      // 大きく描いた分だけ薄くして、光の量を保つ。遠い粒は、間の水で暗くなる
      float spread = sharp / gl_PointSize;
      vLight = min(3.0 * vLight * spread * spread * exp(-0.18 * dist), 1.0);
      vLight *= smoothstep(0.2, 1.2, dist);           // 目の前を通る粒は、薄くして消す
    }`,
  fragmentShader: `varying float vLight, vEdge;
    void main() {
      float r = length(gl_PointCoord - 0.5) * 2.0;    // 点の真ん中で0、縁で1
      gl_FragColor = vec4(0.8, 0.96, 1.0, vLight * (1.0 - smoothstep(vEdge, 1.0, r)));
    }`,
});
const snow = new THREE.Points(grains, grainMat);
snow.frustumCulled = false;
snow.renderOrder = 1;                                 // 光の筋より後に描く
scene.add(snow);

// 同じ動きをJavaScriptで計算する。全部の粒の位置を書き換えて、GPUへ送り直す
const wrap = (v, size) => v - Math.floor(v / size) * size - size / 2;
function placeByCpu(t, count) {
  const p = now.array;
  for (let i = 0, k = 0; i < count; i++, k += 3) {
    const sway = 0.15 * Math.sin(t * 0.6 + own[i] * 40);
    p[k] = wrap(start[k] * BOX.x + 0.06 * t + sway, BOX.x);
    p[k + 1] = wrap(start[k + 1] * BOX.y - (0.03 + 0.06 * own[i]) * t, BOX.y);
    p[k + 2] = wrap(start[k + 2] * BOX.z + 0.04 * t, BOX.z);
  }
  now.addUpdateRange(0, count * 3);                   // 書き換えた所だけを送る
  now.needsUpdate = true;
}

// ---- 操作と、見る位置 ----
listen(params, (p) => {
  grains.setDrawRange(0, p.count);
  grainMat.uniforms.uGpu.value = p.gpu ? 1 : 0;
  grainMat.blending = p.additive ? THREE.AdditiveBlending : THREE.NormalBlending;
  beamMat.blending = grainMat.blending;
  spent = frames = 0;
});
onFrame.push((t) => {
  shared.uTime.value = t;
  if (view.phi < 1) { view.phi = 1; placeCamera(); }  // 水面より上へは出ない
  // 1m先にある1mの物が、何画素の高さで映るか
  grainMat.uniforms.uPixels.value = canvas.height * camera.projectionMatrix.elements[5] / 2;
  if (!params.gpu) placeByCpu(t, params.count);
});
camera.fov = 55;
camera.updateProjectionMatrix();
Object.assign(view, { r: 5, theta: 0.35, phi: 1.5, minR: 2, maxR: 6 });
view.target.set(0, 0, 0);
placeCamera();

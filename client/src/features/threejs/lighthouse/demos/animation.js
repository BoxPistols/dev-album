// ---- 回る灯：2本の光の筋を、1枚描くごとに少しずつ回す ----
Object.assign(view, { r: 12, theta: 0.62, phi: 1.36 });
view.target.set(0, 2.15, 0);
camera.fov = 32;
camera.updateProjectionMatrix();
placeCamera();
relight({ key: 0.03, rim: 0.5, room: 0.12 });            // 部屋を暗くして、夕暮れの明るさにする
renderer.toneMappingExposure = 1.3;
paint.lamp.emissiveIntensity = 30;
paint.pane.emissive.set(0xffa544);
lamp.castShadow = false;

// 灯室の明かり。光の出る点を玉の中で少しずつずらし、手すりの影をやわらかくする
const glow = new THREE.PointLight(0xffb866, 24);
glow.castShadow = true;
glow.shadow.mapSize.set(1024, 1024);
Object.assign(glow.shadow, { bias: -0.002, normalBias: 0.01 });
Object.assign(glow.shadow.camera, { near: 0.13, far: 14 });
lighthouse.add(glow);
onLayer.push((n) => {
  const up = spread(n, 0) * 2 - 1, side = Math.sqrt(1 - up * up);
  const a = spread(n, 1) * 2 * Math.PI;
  glow.position.set(Math.cos(a) * side, up, Math.sin(a) * side).multiplyScalar(0.1);
  glow.position.y += lamp.position.y;
});

// 光の筋：先が広がる筒。空気のちりに散った光なので、奥の景色に足し合わせる
const LENGTH = 7;
const beams = new THREE.Group();
beams.position.y = lamp.position.y;
lighthouse.add(beams);
const air = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, toneMapped: false,
  side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  vertexShader: `varying vec3 vNormal, vView;
    varying float vFar;
    void main() {
      vec4 p = modelViewMatrix * vec4(position, 1.0);
      vNormal = normalMatrix * normal;
      vView = -p.xyz;
      vFar = uv.y;                                       // 灯からの遠さ（0〜1）
      gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: `varying vec3 vNormal, vView;
    varying float vFar;
    void main() {
      // 筒を見通す長さ。縁ほど短い
      float thick = abs(dot(normalize(vNormal), normalize(vView)));
      float away = clamp(vFar, 0.0, 1.0);                // 面を真横から見ると、0〜1を外れる
      float fade = exp(-away * 2.6) * (1.0 - away);      // 遠いほど暗い
      gl_FragColor = vec4(vec3(1.0, 0.72, 0.38) * 0.55 * thick * thick * fade, 1.0);
    }`,
});
for (const side of [1, -1]) {
  const tube = new THREE.CylinderGeometry(0.62, 0.1, LENGTH, 64, 1, true)
    .translate(0, LENGTH / 2 + 0.12, 0);
  const beam = new THREE.Mesh(tube, air);
  beam.rotation.z = -side * Math.PI / 2;                 // 縦の筒を、横に倒す
  beams.add(beam);
}

// まぶしさ：筋がこちらを向いた瞬間だけ、灯に重ねた丸い光を強くする
const flare = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.ShaderMaterial({
  uniforms: { uPower: { value: 0 } },
  transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  blending: THREE.AdditiveBlending,
  vertexShader: `varying vec2 vAt;
    void main() {
      vAt = position.xy / 2.0;
      vec4 p = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      p.xy += position.xy;                               // 板の向きは、いつも画面の正面
      gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: `uniform float uPower;
    varying vec2 vAt;
    void main() {
      float r = length(vAt);                             // 中心からの遠さ（縁が1）
      float glow = 0.05 / (r * r + 0.02) * (1.0 - smoothstep(0.2, 1.0, r));
      gl_FragColor = vec4(vec3(1.0, 0.72, 0.38) * uPower * glow, 1.0);
    }`,
}));
flare.position.y = lamp.position.y;
lighthouse.add(flare);
const beamDirection = new THREE.Vector3(), toCamera = new THREE.Vector3();
function shine() {
  beamDirection.set(1, 0, 0).applyQuaternion(beams.quaternion);
  flare.getWorldPosition(toCamera).negate().add(camera.position).normalize();
  const facing = Math.abs(beamDirection.dot(toCamera));  // 向きがそろえば1、直角なら0
  flare.material.uniforms.uPower.value = facing ** 90;
}

// 回し方：経過した時間から決めるか、1枚ごとに決まった角度を足すか
const params = { byTime: true, speed: 0.6, fps: 60 };    // 決め方・1秒に回る角度・1秒に描く枚数
listen(params, () => {});
const PER_FRAME = 0.01;                                  // 1枚ごとに足す角度（ラジアン）
const drawLayers = draw;
let last = 0, next = 0;
draw = () => {
  moving = !paused;                                      // 止めている間は、絵を重ねて細部を出す
  if (moving) {
    if (clock < next - 0.002) return;                    // 次の1枚の時刻が来るまで描かない
    next = Math.max(next + 1 / params.fps, clock);
    const delta = clock - last;                          // 前の1枚から経過した秒数
    last = clock;
    beams.rotation.y += params.byTime ? params.speed * delta : PER_FRAME;
  }
  shine();
  drawLayers();
};

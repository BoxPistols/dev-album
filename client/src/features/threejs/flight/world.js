// ---- 世界：天気・地面・影を、毎フレーム決まった順に進める ----
let landLit = false; // 山の影を、いまの太陽の向きで描き終えたか
let sunSeen = 1; // 機体に太陽がどれだけ当たっているか（山の影に入ると0に近づく）
function startWorld() {
  camera.near = 0.35;
  camera.far = 200000;
  camera.updateProjectionMatrix();
  shadowReach(7);
  makeWater(SHORE_GLSL, landUniforms, 140000); // 高い所から見下ろすので、海の網を遠くまで広げる
}
function setFlightWeather(values) {
  if (!setWeather(values)) return; // 天気が変わっていなければ、影も空も描き直さない
  sunLamp.color.copy(seaUniforms.uSunColor.value).multiplyScalar(1 / SUN_POWER);
  landLit = false;
}
// 機体を動かす前にすること。空と波は毎フレーム、ほかは変わったときだけ作り直す
function prepareWorld(t, dt) {
  updateSea(t, dt);
  // 島の形は、最初の1回だけ
  if (!landReady) {
    buildLand();
    readGround();
  }
  // 山の影は、太陽が動いたときだけ
  if (!landLit) {
    lightLand();
    landLit = true;
  }
  // 機体に映り込む空も、空が変わったときだけ
  if (skyChanged) {
    updateEnvironment();
    skyChanged = false;
  }
}
// 機体から太陽の方へ進み、山に当たれば、影に入っている
function inMountainShadow(p, sun) {
  for (let d = 60; d < 2600; d *= 1.35) {
    if (groundAt(p.x + sun.x * d, p.z + sun.z * d) > p.y + sun.y * d) return true;
  }
  return false;
}
// 機体とカメラが決まった後にすること：影、地面の細かさ、背景
function finishWorld(dt) {
  const open = inMountainShadow(plane.position, airUniforms.uSun.value) ? 0.06 : 1;
  sunSeen = ease(sunSeen, open, 0.35, dt || 1);
  sunLamp.intensity = SUN_POWER * sunSeen;
  aimSun(plane.position);
  renderer.shadowMap.needsUpdate = true;
  updateLand();
  updateBackdrop();
}

// ---- 翼の先から伸びる、空気の渦の筋。きつく曲がるときほど濃い ----
const TRAIL = 70; // 1本の筋をつくる点の数
function makeTrail(side) {
  const geometry = new THREE.BufferGeometry();
  const index = [];
  for (let i = 0; i < TRAIL - 1; i++) {
    const a = i * 2;
    index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 6), 3));
  geometry.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(TRAIL * 2), 1));
  geometry.setIndex(index);
  const { uSunColor, tPano, uSunPower } = seaUniforms;
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uSunColor, tPano, uSunPower },
    vertexShader: `
      attribute float alpha; varying float vA;
      void main() { vA = alpha; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      varying float vA; uniform vec3 uSunColor; uniform sampler2D tPano; uniform float uSunPower;
      void main() {
        vec3 sky = texture2D(tPano, vec2(0.5, 0.55)).rgb * uSunPower;
        gl_FragColor = vec4(uSunColor * 0.22 + sky * 0.8, vA);
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { mesh, tip: V(...tipAt(side)), points: [] };
}
const trails = [makeTrail(1), makeTrail(-1)];
const wide = V(0, 0, 0);
const toEye = V(0, 0, 0);
function updateTrails(f, dt) {
  if (dt === 0) return;
  const strength = smooth(f.lift * (f.speed / 70) ** 2, 0.55, 1.5) * 0.5;
  for (const { mesh, tip, points } of trails) {
    // いまの翼の先を先頭に足す。いっぱいになったら、いちばん古い点を使い回す
    const head = points.length < TRAIL ? { p: V(0, 0, 0) } : points.pop();
    head.a = strength;
    plane.localToWorld(head.p.copy(tip));
    points.unshift(head);
    const { position, alpha } = mesh.geometry.attributes;
    const last = points.length - 1;
    for (let i = 0; i < TRAIL; i++) {
      const at = points[Math.min(i, last)];
      const next = points[Math.min(i + 1, last)];
      const a = i < last ? at.a * (1 - i / TRAIL) ** 1.5 : 0;
      // カメラの方を向いた、細い面にする。古い点ほど広げる
      wide.copy(at.p).sub(next.p).cross(toEye.copy(camera.position).sub(at.p)).normalize();
      wide.multiplyScalar(0.05 + i * 0.004);
      position.setXYZ(i * 2, at.p.x + wide.x, at.p.y + wide.y, at.p.z + wide.z);
      position.setXYZ(i * 2 + 1, at.p.x - wide.x, at.p.y - wide.y, at.p.z - wide.z);
      alpha.setX(i * 2, a);
      alpha.setX(i * 2 + 1, a);
    }
    position.needsUpdate = alpha.needsUpdate = true;
  }
}

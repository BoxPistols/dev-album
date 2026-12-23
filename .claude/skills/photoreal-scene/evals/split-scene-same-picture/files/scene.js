// 灯台の島（three.js r160のグローバル版で動く）
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xcfe0ea, 60, 260);
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 600);
let angle = 0.6, height = 9, distance = 44;
let dragging = false, lastX = 0, lastY = 0;
renderer.domElement.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
window.addEventListener('pointerup', () => { dragging = false; });
window.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  angle -= (e.clientX - lastX) * 0.005;
  height = Math.min(40, Math.max(3, height + (e.clientY - lastY) * 0.05));
  lastX = e.clientX; lastY = e.clientY;
});
renderer.domElement.addEventListener('wheel', (e) => { distance = Math.min(90, Math.max(20, distance * (1 + e.deltaY * 0.001))); });

// 空
const skyMaterial = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { uTime: { value: 0 } },
  vertexShader: `varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    varying vec3 vDir; uniform float uTime;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; } return v; }
    void main() {
      vec3 d = normalize(vDir);
      vec3 sun = normalize(vec3(-0.5, 0.55, 0.35));
      float h = max(d.y, 0.0);
      vec3 col = mix(vec3(0.80, 0.88, 0.92), vec3(0.22, 0.45, 0.78), pow(h, 0.45));
      col += vec3(1.0, 0.85, 0.6) * pow(max(dot(d, sun), 0.0), 400.0) * 4.0;
      col += vec3(1.0, 0.85, 0.6) * pow(max(dot(d, sun), 0.0), 8.0) * 0.18;
      if (d.y > 0.01) {
        vec2 p = d.xz / (d.y + 0.1) * 1.4 + uTime * 0.01;
        float c = smoothstep(0.5, 0.8, fbm(p));
        col = mix(col, vec3(1.0, 0.98, 0.95), c * smoothstep(0.01, 0.2, d.y));
      }
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), skyMaterial);
scene.add(sky);

// 光
const hemi = new THREE.HemisphereLight(0xbfd8ee, 0x6b6a55, 1.3);
scene.add(hemi);
const sunLight = new THREE.DirectionalLight(0xfff0d8, 3.2);
sunLight.position.set(-0.5 * 60, 0.55 * 60, 0.35 * 60);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -30; sunLight.shadow.camera.right = 30;
sunLight.shadow.camera.top = 30; sunLight.shadow.camera.bottom = -30;
sunLight.shadow.camera.near = 10; sunLight.shadow.camera.far = 120;
sunLight.shadow.bias = -0.0005; sunLight.shadow.normalBias = 0.05;
scene.add(sunLight);

// 海
const seaMaterial = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 } },
  vertexShader: `
    uniform float uTime; varying vec3 vWorld;
    void main() {
      vec3 p = position;
      p.y += sin(p.x * 0.22 + uTime * 1.1) * 0.22 + sin(p.z * 0.31 + uTime * 0.9) * 0.16 + sin((p.x + p.z) * 0.13 + uTime * 0.6) * 0.3;
      vWorld = p;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: `
    uniform float uTime; varying vec3 vWorld;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; } return v; }
    void main() {
      vec2 q = vWorld.xz;
      float e = 0.12;
      float h0 = fbm(q * 0.6 + uTime * 0.25), hx = fbm((q + vec2(e, 0.0)) * 0.6 + uTime * 0.25), hz = fbm((q + vec2(0.0, e)) * 0.6 + uTime * 0.25);
      vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
      n = normalize(n + vec3(h0 - hx, 0.0, h0 - hz) * 2.2);
      vec3 v = normalize(cameraPosition - vWorld);
      vec3 sun = normalize(vec3(-0.5, 0.55, 0.35));
      float f = 0.02 + 0.98 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
      vec3 r = reflect(-v, n);
      vec3 skyCol = mix(vec3(0.80, 0.88, 0.92), vec3(0.22, 0.45, 0.78), pow(max(r.y, 0.0), 0.45));
      vec3 deep = vec3(0.01, 0.10, 0.16), shallow = vec3(0.05, 0.34, 0.36);
      float shore = 1.0 - smoothstep(13.0, 22.0, length(q * vec2(1.0, 1.25)) + fbm(q * 0.2) * 5.0);
      vec3 col = mix(deep, shallow, shore);
      col = mix(col, skyCol, f);
      col += vec3(1.0, 0.85, 0.6) * pow(max(dot(r, sun), 0.0), 500.0) * 6.0;
      float foam = smoothstep(0.55, 0.75, fbm(q * 1.5 - uTime * 0.2)) * smoothstep(0.5, 1.0, shore);
      col = mix(col, vec3(0.92, 0.95, 0.95), foam * 0.8);
      float far = smoothstep(60.0, 260.0, length(cameraPosition - vWorld));
      col = mix(col, vec3(0.62, 0.74, 0.82), far);
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
const seaGeometry = new THREE.PlaneGeometry(600, 600, 220, 220);
seaGeometry.rotateX(-Math.PI / 2);
scene.add(new THREE.Mesh(seaGeometry, seaMaterial));

// 島
function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function noise2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy) * (1 - fx) + hash2(ix + 1, iy) * fx, b = hash2(ix, iy + 1) * (1 - fx) + hash2(ix + 1, iy + 1) * fx;
  return a * (1 - fy) + b * fy;
}
function islandHeight(x, z) {
  const d = Math.sqrt(x * x + z * z * 1.6);
  let y = 5.2 * Math.exp(-d * d / 130) - 1.4;
  y += (noise2(x * 0.25, z * 0.25) - 0.5) * 1.8 + (noise2(x * 0.8, z * 0.8) - 0.5) * 0.6 + (noise2(x * 2.4, z * 2.4) - 0.5) * 0.18;
  return y;
}
const islandGeometry = new THREE.PlaneGeometry(50, 50, 160, 160);
islandGeometry.rotateX(-Math.PI / 2);
{
  const p = islandGeometry.attributes.position, colors = [];
  for (let i = 0; i < p.count; i++) p.setY(i, islandHeight(p.getX(i), p.getZ(i)));
  islandGeometry.computeVertexNormals();
  const normal = islandGeometry.attributes.normal;
  const sand = new THREE.Color(0xd9c79a), grass = new THREE.Color(0x5f7f3a), rock = new THREE.Color(0x7a736a);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), slope = 1 - normal.getY(i), c = new THREE.Color();
    c.copy(sand).lerp(grass, Math.min(1, Math.max(0, (y - 0.7) / 0.8)));
    c.lerp(rock, Math.min(1, Math.max(0, (slope - 0.18) / 0.2)));
    const k = 0.85 + noise2(p.getX(i) * 3, p.getZ(i) * 3) * 0.3;
    colors.push(c.r * k, c.g * k, c.b * k);
  }
  islandGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
}
const island = new THREE.Mesh(islandGeometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
island.receiveShadow = true; island.castShadow = true;
scene.add(island);

// 岩
for (let i = 0; i < 26; i++) {
  const a = Math.random() * Math.PI * 2, r = 9 + Math.random() * 6;
  const x = Math.cos(a) * r, z = Math.sin(a) * r / 1.25, s = 0.3 + Math.random() * 0.9;
  const g = new THREE.IcosahedronGeometry(s, 2), p = g.attributes.position;
  for (let j = 0; j < p.count; j++) {
    const k = 0.8 + noise2(p.getX(j) * 2 + i * 7, p.getY(j) * 2 + p.getZ(j) * 2) * 0.45;
    p.setXYZ(j, p.getX(j) * k, p.getY(j) * k * 0.75, p.getZ(j) * k);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x6d675f, roughness: 0.9 }));
  m.position.set(x, islandHeight(x, z) + s * 0.1, z);
  m.rotation.y = Math.random() * 6;
  m.castShadow = true; m.receiveShadow = true;
  scene.add(m);
}

// 木
for (let i = 0; i < 40; i++) {
  const a = Math.random() * Math.PI * 2, r = 2.5 + Math.random() * 6.5;
  const x = Math.cos(a) * r, z = Math.sin(a) * r / 1.25, y = islandHeight(x, z);
  if (y < 1.2 || Math.hypot(x, z) < 2.6) continue;
  const s = 0.6 + Math.random() * 0.7;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * s, 0.1 * s, 0.9 * s, 7), new THREE.MeshStandardMaterial({ color: 0x5a4431, roughness: 1 }));
  trunk.position.set(x, y + 0.4 * s, z);
  trunk.castShadow = true; trunk.receiveShadow = true;
  scene.add(trunk);
  for (let j = 0; j < 3; j++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry((0.62 - j * 0.14) * s, 0.9 * s, 9), new THREE.MeshStandardMaterial({ color: new THREE.Color(0x3f6b33).multiplyScalar(0.8 + Math.random() * 0.4), roughness: 1 }));
    leaf.position.set(x, y + (0.95 + j * 0.45) * s, z);
    leaf.rotation.y = Math.random() * 3;
    leaf.castShadow = true; leaf.receiveShadow = true;
    scene.add(leaf);
  }
}

// 灯台
const lighthouse = new THREE.Group();
const whiteWall = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.7 });
const redWall = new THREE.MeshStandardMaterial({ color: 0xb8372c, roughness: 0.6 });
for (let i = 0; i < 5; i++) {
  const r0 = 1.05 - i * 0.09, r1 = 1.05 - (i + 1) * 0.09;
  const part = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 1.25, 32), i % 2 ? redWall : whiteWall);
  part.position.y = 0.625 + i * 1.25;
  part.castShadow = true; part.receiveShadow = true;
  lighthouse.add(part);
}
const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.8, 0.16, 32), new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.5, metalness: 0.6 }));
deck.position.y = 6.33; deck.castShadow = true; deck.receiveShadow = true;
lighthouse.add(deck);
for (let i = 0; i < 16; i++) {
  const a = i / 16 * Math.PI * 2;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 6), new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.5, metalness: 0.6 }));
  post.position.set(Math.cos(a) * 0.9, 6.62, Math.sin(a) * 0.9);
  post.castShadow = true;
  lighthouse.add(post);
}
const rail = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.022, 8, 48), new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.5, metalness: 0.6 }));
rail.rotation.x = Math.PI / 2; rail.position.y = 6.83; rail.castShadow = true;
lighthouse.add(rail);
const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.8, 24), new THREE.MeshStandardMaterial({ color: 0xfff1c4, emissive: 0xffd98a, emissiveIntensity: 1.6, roughness: 0.2 }));
glass.position.y = 6.8;
lighthouse.add(glass);
const roof = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.6, 32), redWall);
roof.position.y = 7.5; roof.castShadow = true;
lighthouse.add(roof);
lighthouse.position.set(0.4, islandHeight(0.4, 0) - 0.3, 0);
scene.add(lighthouse);

// かもめ
const birds = [];
for (let i = 0; i < 9; i++) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.12, 0, 0, -0.16, -0.75, 0.16, -0.05, 0, 0, 0.12, 0.75, 0.16, -0.05, 0, 0, -0.16], 3));
  g.computeVertexNormals();
  const bird = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 1 }));
  bird.userData = { r: 6 + Math.random() * 9, y: 8 + Math.random() * 5, phase: Math.random() * 6.28, speed: 0.25 + Math.random() * 0.2 };
  birds.push(bird);
  scene.add(bird);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function animate(ms) {
  const t = ms / 1000;
  skyMaterial.uniforms.uTime.value = t;
  seaMaterial.uniforms.uTime.value = t;
  if (!dragging) angle += 0.0004;
  camera.position.set(Math.sin(angle) * distance, height, Math.cos(angle) * distance);
  camera.lookAt(new THREE.Vector3(0, 3.2, 0));
  sky.position.copy(camera.position);
  for (const b of birds) {
    const u = b.userData, a = u.phase + t * u.speed;
    b.position.set(Math.cos(a) * u.r, u.y + Math.sin(t * 1.3 + u.phase) * 0.4, Math.sin(a) * u.r);
    b.rotation.set(0, -a + Math.PI, 0);
    const flap = Math.sin(t * 7 + u.phase) * 0.28, p = b.geometry.attributes.position;
    p.setY(2, 0.1 + flap); p.setY(4, 0.1 + flap);
    p.needsUpdate = true;
  }
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

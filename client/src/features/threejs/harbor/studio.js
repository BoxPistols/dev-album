// ---- 光と台：模型を撮影するように、環境光・窓・太陽の3つで照らす ----
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;     // 動かない物の影は、最初の1回だけ撮る
renderer.shadowMap.needsUpdate = true;
scene.background = new THREE.Color(0xe2e8ea);

// 環境光：上が空の色、下が台の照り返しの色。大きな窓も1枚置く
const room = new THREE.Scene();
room.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide,
  vertexShader: `varying vec3 vDir;
    void main() {
      vDir = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `varying vec3 vDir;
    void main() {
      float up = normalize(vDir).y;
      vec3 c = mix(vec3(0.42, 0.46, 0.49), vec3(0.4, 0.51, 0.66), smoothstep(0.0, 0.8, up));
      c = mix(c, vec3(0.22, 0.2, 0.18), smoothstep(0.0, 0.3, -up));
      gl_FragColor = vec4(c, 1.0);
    }`,
})));
const windowLight = new THREE.Mesh(
  new THREE.PlaneGeometry(36, 18),
  new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 7, 7) })
);
windowLight.position.set(14, 26, -34);
windowLight.lookAt(0, 0, 0);
room.add(windowLight);
// 部屋を1回だけ撮って、影の中の明るさと、水や金属への映り込みに使う
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(room, 0.03).texture;

const sun = new THREE.DirectionalLight(0xfff0da, 2.5);
sun.position.set(-7, 6, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 26 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
scene.add(sun);

// 台：影だけを受ける、透明な床。模型の真下は、太陽の影とは別に、にじんだ暗がりを重ねる
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
  new THREE.ShadowMaterial({ opacity: 0.22 })
);
floor.receiveShadow = true;
scene.add(floor);
const shade = document.createElement('canvas');   // 暗がりの濃さの画像。白い所ほど濃い
shade.width = shade.height = 256;
{
  const g = shade.getContext('2d');
  g.fillRect(0, 0, 256, 256);                 // 黒で塗る。黒は透明になる
  g.shadowColor = '#fff'; g.shadowBlur = 34; g.shadowOffsetX = 1000;
  g.fillRect(58 - 1000, 58, 140, 140);        // 枠の外に描き、にじんだ影だけを枠の中に落とす
}
const contact = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 18).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({
    color: 0x4f6673, opacity: 0.75, alphaMap: new THREE.CanvasTexture(shade),
    transparent: true, depthWrite: false,
  })
);
scene.add(contact);
function setFloor(y) { floor.position.y = y; contact.position.y = y + 0.005; }

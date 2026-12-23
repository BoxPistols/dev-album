// ---- 撮影台：四角い照明を2つ置いた、明るい部屋 ----
// 照明の明るさ・大きさ・位置を1か所で決め、映り込み・明るさ・影のすべてに同じ値を使う
const PAPER = new THREE.Color(0.5, 0.61, 0.65);          // 床に敷いた紙の色（光をはね返す割合）
const ROOM = new THREE.Color(0.36, 0.39, 0.43);          // 部屋の壁と天井の明るさ
const LAMPS = [
  // 主役の照明。左の上から当てる
  { at: [-6.5, 7.5, 4.5], w: 5.4, h: 3.6, power: 15, color: new THREE.Color(1, 0.93, 0.84) },
  // 右の縦長の照明。輪郭に細い光を足す
  { at: [9, 3.6, 1.5], w: 1.6, h: 6.4, power: 5.5, color: new THREE.Color(0.84, 0.92, 1) },
];
const room = new THREE.Scene();
room.background = new THREE.Color();
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial()
);
ground.position.y = -1.4;
room.add(ground);
for (const lamp of LAMPS) {
  const shape = new THREE.PlaneGeometry(lamp.w, lamp.h);
  lamp.panel = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  lamp.panel.position.set(...lamp.at);
  lamp.panel.lookAt(0, 0, 0);
  lamp.panel.updateMatrixWorld();
  room.add(lamp.panel);
  // 照明の面積と距離から、台に届く光の強さを求める
  lamp.reach = lamp.power * lamp.w * lamp.h / lamp.panel.position.lengthSq();
  lamp.light = new THREE.DirectionalLight(lamp.color);
}
// 天井と壁からの光。重ね描きの部品が、向きを変えながら1本ずつ当てる。物の足もとやすき間が暗くなる
const dome = { light: new THREE.DirectionalLight(ROOM) };
dome.light.position.set(1, 12, 2);
for (const { light } of [...LAMPS, dome]) {
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.bias = -0.0006;
  light.shadow.normalBias = 0.025;
  Object.assign(light.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 30 });
  scene.add(light, light.target);
}
LAMPS.forEach(({ light, panel }) => light.position.copy(panel.position));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// 影の縁：遮っている物が遠いほど、広くぼかす。照明の大きさと回す角度を、1つの数（radius）に詰めて渡す
const softShadow = `
vec2 disc(int i, float n, float turn) {                  // 円の中に、かたよりなく並ぶ点
  float a = float(i) * 2.39996 + turn;
  return sqrt((float(i) + 0.5) / n) * vec2(cos(a), sin(a));
}
float getShadow(sampler2D map, vec2 mapSize, float bias, float radius, vec4 coord) {
  vec3 c = coord.xyz / coord.w;
  c.z += bias;
  if (c.z > 1.0 || abs(c.x - 0.5) > 0.5 || abs(c.y - 0.5) > 0.5) return 1.0;
  float size = floor(radius) * 0.001;                    // 照明の大きさ ÷ 距離
  float grain = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))));
  float turn = 6.2832 * fract(fract(radius) + grain);
  float found = 0.0, depth = 0.0;
  for (int i = 0; i < 6; i++) {                          // まず、遮っている物までの距離を探す
    float d = unpackRGBAToDepth(texture2D(map, c.xy + disc(i, 6.0, turn) * size * 0.25));
    if (d < c.z) { depth += d; found += 1.0; }
  }
  if (found == 0.0) return 1.0;
  float gap = (c.z - depth / found) * 29.5;              // 遮っている物との間（影を撮る奥行きは29.5）
  float wide = size * gap / 10.0;                        // 間に比例して広げる（影を撮る幅は10）
  float lit = 0.0;
  for (int i = 0; i < 10; i++) {
    lit += step(c.z, unpackRGBAToDepth(texture2D(map, c.xy + disc(i, 10.0, turn) * wide)));
  }
  return lit / 10.0;
}
`;
const { ShaderChunk } = THREE;
ShaderChunk.shadowmap_pars_fragment = ShaderChunk.shadowmap_pars_fragment
  .replace('float getShadow(', softShadow + 'float hardShadow(');   // 元の関数は、名前を変えて残す

// 明るさは倍率で変える。照明・部屋・床の紙・映り込みを、まとめて計算し直す
const level = { key: 1, rim: 1, room: 1 };               // 主役の照明・輪郭の照明・部屋
const paper = new THREE.Color();
const bounce = new THREE.HemisphereLight(0x000000, 0xffffff, Math.PI);   // 床の紙からの照り返し
scene.add(bounce);
scene.background = paper;
const pmrem = new THREE.PMREMGenerator(renderer);
let mirror = null, redraw = () => {};                    // redrawは、重ね描きの部品が中身を入れる
function relight(next = {}) {
  Object.assign(level, next);
  room.background.copy(ROOM).multiplyScalar(level.room);
  dome.light.intensity = 2 * Math.PI * level.room;
  paper.copy(room.background).multiplyScalar(Math.PI);   // まず、床の紙に届く光を足し合わせる
  [level.key, level.rim].forEach((rate, i) => {
    const { panel, light, color, power, reach } = LAMPS[i];
    panel.material.color.copy(color).multiplyScalar(power * rate);
    light.intensity = reach * rate;
    const slant = panel.position.y / panel.position.length();   // 斜めから当たるほど、光は広がって弱くなる
    paper.add(color.clone().multiplyScalar(reach * rate * slant));
  });
  paper.multiply(PAPER).multiplyScalar(1 / Math.PI);     // そのうち、紙がはね返す分
  ground.material.color.copy(paper);
  bounce.groundColor.copy(paper);
  if (mirror) mirror.dispose();
  mirror = pmrem.fromScene(room, 0.01);                  // 映り込みは、部屋を1回だけ撮った画像から引く
  scene.environment = mirror.texture;
  redraw();
}
// 部屋の明るさは天井からの光で足しているので、映り込みの画像からは二重に数えない。
// 照明そのものの映り込みは、反対に、画像のほうだけに任せる
ShaderChunk.lights_fragment_maps = ShaderChunk.lights_fragment_maps
  .replace(/iblIrradiance \+= getIBLIrradiance\([^;]*;/, '');
ShaderChunk.lights_physical_pars_fragment = ShaderChunk.lights_physical_pars_fragment
  .replace(/reflectedLight\.directSpecular \+= irradiance \* BRDF_GGX\([^;]*;/, '')
  .replace(/clearcoatSpecularDirect \+= [^;]*;/, '');
relight();

// 床：背景と同じ明るさの紙。遠くへ行くほど背景に溶ける
const fade = document.createElement('canvas');
fade.width = fade.height = 256;
{
  const g = fade.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, '#fff'); r.addColorStop(0.55, '#fff'); r.addColorStop(1, '#000');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
}
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(9, 64).rotateX(-Math.PI / 2),
  new THREE.MeshLambertMaterial({
    color: PAPER, alphaMap: new THREE.CanvasTexture(fade), transparent: true, depthWrite: false,
  })
);
floor.receiveShadow = true;
floor.renderOrder = -1;
scene.add(floor);

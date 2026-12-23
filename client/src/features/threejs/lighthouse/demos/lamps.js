// ---- 光の種類：同じ物に1種類ずつ光を当てて、並べる ----
moving = false;
Object.assign(view, { r: 9, theta: 0.3, phi: 1, minR: 3 });
view.target.set(0, 0.72, 0.1);
camera.fov = 30;
camera.updateProjectionMatrix();
placeCamera();
// 撮影台の照明を消す。つやのある面に映る部屋だけを、薄暗く残す
for (const { light, panel } of LAMPS) light.visible = panel.visible = false;
dome.light.visible = bounce.visible = false;
relight({ key: 0, rim: 0, room: 0.25 });
floor.scale.set(3, 1, 3);                                // 光の広がりが見えるように、床を広げる
// 撮影台の部品は、照明のつやを映り込みの画像に任せている。ここではThree.jsの元の計算に戻す
ShaderChunk.lights_physical_pars_fragment = ShaderChunk.lights_physical_pars_fragment.replace(
  'reflectedLight.directDiffuse += irradiance * BRDF_Lambert',
  `reflectedLight.directSpecular += irradiance * BRDF_GGX(
    directLight.direction, geometryViewDir, geometryNormal, material );
  reflectedLight.directDiffuse += irradiance * BRDF_Lambert`
);

// ---- 照らす物：台に載せた浮き玉、木箱、細い柱の列 ----
const gloss = new MeshStandardMaterial({ color: 0xb02a20, roughness: 0.28 });
put(scene, drum(0.52, 0.52, 0.34, 0.02), paint.white, -0.55, 0.17, -0.45);
put(scene, new THREE.SphereGeometry(0.4, 96, 48), gloss, -0.55, 0.74, -0.45);
put(scene, box(0.62, 0.62, 0.62), paint.wood, 0.8, 0.31, -0.45).rotation.y = 0.5;
const pole = new THREE.CylinderGeometry(0.03, 0.03, 0.5, 24);
for (let i = 0; i < 6; i++) put(scene, pole, paint.iron, i * 0.36 - 0.9, 0.25, 0.65);

// ---- 光：同じ場所から当てる。powerは、床の中心の明るさがそろう強さ ----
const { DirectionalLight, PointLight, SpotLight, HemisphereLight, AmbientLight } = THREE;
const WARM = 0xfff0dc, CONE = 0.42;                      // スポットライトの広がり（ラジアン）
const WIDE = 1.4, TALL = 1.05;                           // 面の光の大きさ
const KINDS = [
  { name: '平行光', note: '影は、どれも同じ向き', power: 2.7,
    light: new DirectionalLight(WARM) },
  { name: '点光源', note: '影が放射状に広がる', power: 20, light: new PointLight(WARM) },
  { name: 'スポットライト', note: '円の中だけに届く', power: 20,
    light: new SpotLight(WARM, 0, 0, CONE, 0.25) },
  // RectAreaLight（面の光）は影を落とさない。そこで、光の出る点を面の中でずらしながら重ねる。
  // 面は正面ほど強く光るので、広い円の光の、縁のぼかしで似せる
  { name: '面の光', note: '影の縁がやわらかい', power: 20,
    light: new SpotLight(WARM, 0, 0, 1.5, 1) },
  { name: '空と床からの光', note: '影は無い', power: 2.4,
    light: new HemisphereLight(0xd9e5ec, 0x6a5846) },
  { name: '一様な光', note: '影も丸みも無い', power: 2.2, light: new AmbientLight(0xffffff) },
];
const weak = new AmbientLight(0xc9d8e6);                 // 影の中も読めるように足す、弱い光
scene.add(weak);
for (const kind of KINDS) {
  const { light } = kind;
  kind.mark = new THREE.Group();                         // 光源の印。正面を、床の中心へ向ける
  kind.mark.position.set(-1.5, 2.2, -0.6);
  kind.mark.lookAt(0.1, 0.2, 0.1);
  kind.mark.updateMatrixWorld();
  scene.add(kind.mark, light);
  if (!light.shadow) continue;                           // 空と床からの光、一様な光には影が無い
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.radius = 0;                               // 1枚ごとの影は、縁をぼかさない
  Object.assign(light.shadow.camera, { near: 0.8, far: 14 });
  if (light.target) scene.add(light.target);
}
KINDS[3].light.shadow.focus = 0.5;                       // 影を撮る範囲を、物のある所にしぼる
onLayer.push((n) => {                                    // 1枚ごとに、光の出る点をずらす
  KINDS.forEach(({ light, mark }, i) => {
    if (!light.shadow) return;
    const [w, h] = i === 3 ? [WIDE, TALL] : [0.05, 0.05];
    spot.set((spread(n, 0) - 0.5) * w, (spread(n, 1) - 0.5) * h, 0);
    light.position.copy(mark.localToWorld(spot));
    if (light.target) mark.getWorldDirection(light.target.position).add(light.position);
  });
  // 面の光だけは、点の間が広い。1枚ごとの影もぼかし、重なりの段を見えなくする
  KINDS[3].light.shadow.radius = 40 + spread(n, 1) * 0.99;
});

// ---- 光源の印：光の出る形と、進む向き ----
const bright = new THREE.MeshBasicMaterial({
  color: new THREE.Color(1.7, 1.5, 1.2), side: THREE.DoubleSide,
});
const amber = new THREE.MeshBasicMaterial({ color: 0xdf9a3c });
function ray(i, x, y, z, from, to) {                     // (x, y, z)の向きの、先が細くなる針
  const line = new THREE.Mesh(new THREE.ConeGeometry(0.022, to - from, 12), amber);
  const way = new Vector3(x, y, z).normalize();
  line.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), way);
  line.position.copy(way).multiplyScalar((from + to) / 2);
  KINDS[i].mark.add(line);
  return line;
}
for (let i = 0; i < 4; i++) {
  const a = (i + 0.5) / 2 * Math.PI, t = Math.tan(CONE);
  ray(0, 0, 0, 1, -0.3, 0.6).position.x = i * 0.24 - 0.36;
  ray(2, Math.cos(a) * t, Math.sin(a) * t, 1, 0.3, 1.2);
}
for (let i = 0; i < 14; i++) {                           // 全方向に、かたよりなく並べる
  const y = 1 - (i + 0.5) / 7, side = Math.sqrt(1 - y * y), a = i * 2.39996;
  ray(1, Math.cos(a) * side, y, Math.sin(a) * side, 0.16, 0.36);
}
const hood = new THREE.ConeGeometry(0.15, 0.32, 48, 1, true).rotateX(-Math.PI / 2);
KINDS[1].mark.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 32, 16), bright));
const mouth = new THREE.CircleGeometry(0.15, 48).translate(0, 0, 0.16);
KINDS[2].mark.add(new THREE.Mesh(hood, amber), new THREE.Mesh(mouth, bright));
KINDS[3].mark.add(new THREE.Mesh(new THREE.PlaneGeometry(WIDE, TALL), bright));

// ---- 並べて描く：1つの枠に、1種類の光 ----
const params = { kind: 0 };                              // 0は並べる。1からは、1種類だけを描く
listen(params, () => redraw());
const eye = camera.clone();
for (const kind of KINDS) {
  kind.film = makeFilm();
  kind.tag = document.createElement('div');
  kind.tag.style.cssText = 'position:absolute;padding:3px 9px;border-radius:8px;'
    + 'background:rgba(255,255,255,.85);color:#27343a;font:12px/1.6 system-ui,sans-serif;'
    + 'pointer-events:none';
  document.body.append(kind.tag);
  films.push(kind.film);
}
function turnOn(i) {                                     // i番目の光だけをつける
  KINDS.forEach(({ light, power, mark }, k) => {
    light.intensity = k === i ? power : 0;
    if (light.shadow) light.shadow.autoUpdate = k === i;   // 消えている光の影は、計算しない
    mark.visible = k === i;
  });
  weak.intensity = i < 4 ? 0.55 : 0;
  // 背景は、床の遠くと同じ明るさにする。平行光は、斜めに当たる分だけ弱い。
  // 点や面から出る光は、遠くまで届かない
  const { light, power, mark } = KINDS[i];
  const slant = -mark.getWorldDirection(new Vector3()).y;
  const far = [power * slant, 0, 0, 0, power, power][i];
  paper.copy(light.color).multiplyScalar(far);
  paper.add(weak.color.clone().multiplyScalar(weak.intensity));
  paper.multiply(PAPER).multiplyScalar(1 / Math.PI);
}
const GAP = 3;
canvas.style.background = '#fff';                        // 枠の間は、白い線に見せる
let last = '';
draw = () => {
  const shown = params.kind ? [KINDS[params.kind - 1]] : KINDS;
  camera.updateMatrixWorld();
  const now = [...camera.matrixWorld.elements, canvas.width, canvas.height].join();
  if (now !== last) { last = now; redraw(); }            // 視点か大きさが変わったら、重ね直す
  if (shown.every(({ film }) => film.count === STILL)) return;   // 重ね終わったら、画面を残す

  const wide = innerWidth > innerHeight * 1.2, cols = params.kind ? 1 : wide ? 3 : 2;
  const rows = shown.length / cols, ratio = renderer.getPixelRatio();
  const w = Math.floor((innerWidth - GAP * (cols - 1)) / cols);
  const h = Math.floor((innerHeight - GAP * (rows - 1)) / rows);
  eye.copy(camera);
  eye.aspect = w / h;
  eye.fov = w < h ? 37 : camera.fov;                     // 縦長の枠では、広く写す
  eye.updateProjectionMatrix();
  for (const { tag } of KINDS) tag.hidden = true;
  shown.forEach((kind, k) => {
    const { name, note, film, tag } = kind;
    const col = k % cols, row = rows - 1 - Math.floor(k / cols);
    turnOn(KINDS.indexOf(kind));
    shoot(film, eye, Math.round(w * ratio), Math.round(h * ratio));
    const x = cols > 1 ? Math.round(col * (innerWidth - w) / (cols - 1)) : 0;
    const y = rows > 1 ? Math.round(row * (innerHeight - h) / (rows - 1)) : 0;
    renderer.setViewport(x, y, w, h);
    renderer.setScissor(x, y, w, h);
    renderer.setScissorTest(true);
    show(film);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, innerWidth, innerHeight);
    tag.hidden = false;
    tag.textContent = w > 230 ? `${name}：${note}` : name;   // 狭い枠では、名前だけにする
    Object.assign(tag.style, { left: x + 8 + 'px', bottom: y + 8 + 'px' });
  });
};

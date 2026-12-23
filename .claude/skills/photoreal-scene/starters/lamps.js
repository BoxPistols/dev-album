// ---- 照明の一覧から、光・影・照り返し・映り込みをまとめて作る。室内・夜・商品の撮影台で使う ----
// 太陽と空を使わない場面の土台。sea/stage.jsとsea/tools.jsの後につなぐ（sky・clouds・modelの代わり）。
// 単位はm。powerは光る面の明るさで、照らす強さは、面の広さと距離から決まる。別に選ばない
const lamps = [];
let glint = 0.35;   // 映り込みの画像に写す、照明の明るさの割合。1にすると、照らす光と二重に数える（見た目で決めた値。product.jsは1にして、重なる分を引く）

/**
 * 四角い照明を1つ置く。atからaimへ向き、幅wと高さhの面が光る。
 * shadow：影を落とすか。1つごとに場面をもう1回描くので、目立つ照明の2〜4個に絞る
 * shown：光る面を画面にも出すか。器具を自分で作るときはfalse
 * focus：影の画像を、照らす範囲の中央だけに絞る割合。1なら約137度の広さを写すので、手に載る物を照らすときは0.2くらいにする。絞った外には影が落ちない
 * normalBias：影を調べる点を、面から浮かせる量（m）。物の薄い所の厚さより小さくする。0.006は、部屋や家具の大きさに合わせた値
 */
function addLamp({ at, aim = [0, 0, 0], w = 1, h = 1, power = 10, color = 0xffffff, near = 0.4, reach = 15, focus = 1, normalBias = 0.006, shadow = true, shown = true }) {
  const tint = new THREE.Color(color);
  const light = new THREE.SpotLight(tint, 1, 0, 1.2, 1, 2);        // 最後の2は、距離の2乗で弱くなるという意味
  light.position.set(...at); light.target.position.set(...aim);
  light.castShadow = shadow;
  light.shadow.mapSize.set(LIGHT ? 1024 : 2048, LIGHT ? 1024 : 2048);
  // nearが小さいほど、遠くの深度が粗くなり、同じbiasでも足もとから光が漏れる。照明のすぐ前に物が無ければ、大きめにする
  Object.assign(light.shadow, { bias: -0.0002, normalBias, focus });
  Object.assign(light.shadow.camera, { near, far: reach });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial());   // 光って見える面
  face.position.set(...at); face.lookAt(...aim);
  face.visible = shown;
  scene.add(light, light.target, face);
  const lamp = {
    light, face, shown, tint, power,
    set(next) {                                                    // 強さを変える。終わったらupdateSurroundings()を呼ぶ
      lamp.power = next;
      light.intensity = next * w * h;                              // 光度 = 面の明るさ × 面積
      face.material.color.copy(tint).multiplyScalar(next);
    },
  };
  lamp.set(power);
  lamps.push(lamp);
  return lamp;
}

// ---- 照り返しと映り込み：見せたい物の位置から、周りを6方向に撮って使う ----
// 1回撮るたびに、光が1回多くはね返った絵になる。壁や床を場面に置いてあれば、その色と明暗が、物にも映る
const lampCube = new THREE.WebGLCubeRenderTarget(LIGHT ? 128 : 256, { type: THREE.HalfFloatType });
const lampEye = new THREE.CubeCamera(0.05, 300, lampCube), lampPmrem = new THREE.PMREMGenerator(renderer);
let lampEnvironment = null;
/**
 * centerから周りを撮る。hideには、その場所にある見せたい物を渡す（中から撮ると、自分の裏側が写る）。
 * showには、撮る間だけ出したい物を渡す。金属に映す白い板や黒い板を、画面に出さずに使える。
 * 照明や大きな物を動かしたときだけ呼ぶ。毎フレーム呼ぶと重い
 */
function updateSurroundings({ center = [0, 1, 0], hide = [], show = [], bounces = 3 } = {}) {
  const seen = hide.map((o) => o.visible), clear = renderer.autoClear;
  hide.forEach((o) => { o.visible = false; }); show.forEach((o) => { o.visible = true; });
  lamps.forEach(({ face, power, tint }) => { face.visible = true; face.material.color.copy(tint).multiplyScalar(power * glint); });
  renderer.autoClear = true;                                       // stage.jsは自分で消すので切ってある。撮る間だけ戻す
  lampEye.position.set(...center);
  scene.environment = null;
  for (let i = 0; i < bounces; i++) {
    lampEye.update(renderer, scene);
    lampEnvironment = lampPmrem.fromCubemap(lampCube.texture, lampEnvironment);
    scene.environment = lampEnvironment.texture;
  }
  renderer.autoClear = clear;
  hide.forEach((o, i) => { o.visible = seen[i]; }); show.forEach((o) => { o.visible = false; });
  lamps.forEach((lamp) => { lamp.face.visible = lamp.shown; lamp.set(lamp.power); });
}

// 物の足もとの暗がり。照り返しは、床との狭いすき間にも届いたことになるので、その分を濃さで引く（見た目で決める値）
const contactMap = canvasTexture(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(0.55, 'rgba(0,0,0,0.75)'); r.addColorStop(0.8, 'rgba(0,0,0,0.2)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
});
function addContact(x, y, z, w, d, strength = 0.5) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
    map: contactMap, color: 0x000000, transparent: true, opacity: strength, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  }));
  m.position.set(x, y + 0.001, z);
  scene.add(m);
  return m;
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// ---- 商品の撮影台：決めた色のまま見せる仕上げ、四角い映り込み、台に落ちる柔らかい影 ----
// sea/stage.js・sea/tools.js・starters/lamps.jsの後につなぐ。物と台が動かず、視点だけが回る場面で使う。
glint = 1;   // 照明を、そのままの明るさで映す。重なって数える分は、forProduct()が引く

/**
 * 仕上げを、商品の色を変えない設定にする。自動露出・締まり・鮮やかさを切り、明るさの変換を、AgXからKhronosのPBR Neutralに替える。
 * PBR Neutralは、暗い所から中くらいの明るさまでの色をほぼ変えず、明るい所だけを白へ寄せる
 */
function showTrueColors({ exposure = 1, bloom = 0.04, vignette = 0.3 } = {}) {
  const swap = (from, to) => {
    if (!finalPass.fragmentShader.includes(from)) throw new Error(`stage.jsの仕上げに「${from}」が見つからない`);
    finalPass.fragmentShader = finalPass.fragmentShader.replace(from, to);
  };
  swap('vec3 toSrgb(', `vec3 neutral(vec3 c) {
    const float START = 0.76, FADE = 0.15;                     // 抑え始める明るさと、白へ寄せる速さ
    float low = min(c.r, min(c.g, c.b));
    c -= low < 0.08 ? low - 6.25 * low * low : 0.04;           // 表面の反射（約4%）で白っぽくなる分を引く
    float peak = max(c.r, max(c.g, c.b));
    if (peak < START) return c;
    float room = 1.0 - START, held = 1.0 - room * room / (peak + room - START);
    return mix(c * held / peak, vec3(held), 1.0 - 1.0 / (FADE * (peak - held) + 1.0));
  }
  vec3 toSrgb(`);
  swap('agx(c), uTone', 'neutral(max(c, 0.0)), uTone');
  const values = { uExposure: exposure, uBloom: bloom, uVignette: vignette, uContrast: 1, uSaturation: 1 };
  Object.entries(values).forEach(([key, value]) => { finalPass.uniforms[key].value = value; });
  adaptPass.uniforms.uAuto.value = 0;
  finalPass.needsUpdate = true;
}

/**
 * 金属やつやのある面に映すための、縦長の板を並べる。updateSurroundings({ show: [cards] })で、撮る間だけ出す。
 * listの1件は[向き, 幅, 明るさ]。向きは手前（+z）から右（+x）へ測った度、明るさ0は黒い板。白の隣に黒を置くと、形の縁がはっきりする
 */
function addCards(list, { center = [0, 0.2, 0], away = 2, height = 2.4 } = {}) {
  const cards = new THREE.Group();
  for (const [angle, width, level] of list) {
    const a = angle * Math.PI / 180, material = new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(level + 0.02) });
    const card = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    card.position.set(center[0] + Math.sin(a) * away, center[1], center[2] + Math.cos(a) * away);
    card.lookAt(...center);
    cards.add(card);
  }
  cards.visible = false;
  scene.add(cards);
  return cards;
}

// ---- 映り込みの分担 ----
// 点の照明の反射は丸い点になる。四角い照明の形のまま映すために、つやは周りを撮った画像だけに任せる。
// 画像には照明も写っているので、そのままでは、照らす光を2回数える。照明から直接届く分を、割合で引く
const lampShares = { uToward: { value: [] }, uArrive: { value: [] } };
/** 照明と物の位置から、引く量を決める。照明の強さを変えたら、updateSurroundings()と一緒に呼ぶ */
function shareLamps(center = [0, 0.2, 0]) {
  const from = V(...center);
  lampShares.uToward.value = lamps.map(({ face }) => face.position.clone().sub(from).normalize());
  lampShares.uArrive.value = lamps.map(({ face, tint, power }) => {
    const { width, height } = face.geometry.parameters;
    return tint.clone().multiplyScalar(power * width * height / face.position.distanceToSquared(from));   // 明るさ × 見かけの広さ
  });
}
let ownShaders = 0;
/** 見せたい物と台の材質を、上の分担に合わせる。照明を全部置いた後に、材質ごとに1回呼ぶ */
function forProduct(material, more = null) {
  const count = lamps.length;
  if (!count) throw new Error('forProduct()は、addLamp()で照明を置いた後に呼ぶ');
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, lampShares);
    s.fragmentShader = `uniform vec3 uToward[${count}]; uniform vec3 uArrive[${count}];\n` + s.fragmentShader
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        vec3 twice = vec3(0.0);
        for (int k = 0; k < ${count}; k++) twice += uArrive[k] * max(dot(geometryNormal, (viewMatrix * vec4(uToward[k], 0.0)).xyz), 0.0);
        iblIrradiance *= clamp(1.0 - dot(twice, vec3(1.0)) / max(dot(iblIrradiance, vec3(1.0)), 1e-4), 0.15, 1.0);   // 色ごとに引くと、足りない色だけが残って色が付く`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directSpecular = vec3(0.0);
        #ifdef USE_CLEARCOAT
          clearcoatSpecularDirect = vec3(0.0);
        #endif`);
    if (more) more(s);
  };
  const name = `product-${count}-${more ? ++ownShaders : 0}`;
  material.customProgramCacheKey = () => name;                      // 処理を足した材質には、別々のシェーダーを作る。使い回すと、影の幅などが別の材質の値になる
  return material;
}

/**
 * 台（高さ0の平らな面）に落ちる影を、開いたときに1回だけ計算して画像に残す。
 * 照明の面の中で位置を変えながら、物の形を台へ写し、重ねて平均する。照明が大きいほど、物から離れた影ほど、縁がぼける。
 * object：影を落とす物（場面のすぐ下に置いた物かグループ）。lit：影を付ける照明（addLampの返り値。3つまで）。span：影を付ける正方形の幅（m）。
 * 返り値は、赤・緑・青が照明ごとの届く割合、不透明度が部屋全体の光の届く割合の画像
 */
function bakeShadows(object, lit, { span = 1.2, size = LIGHT ? 512 : 1024, times = LIGHT ? 40 : 96 } = {}) {
  const baked = hdrTarget(size, size), mask = hdrTarget(size, size, { type: THREE.UnsignedByteType, depthBuffer: true, samples: 4 });
  const stand = new THREE.Scene(), eye = new THREE.Camera(), parent = object.parent, half = span / 2, at = new THREE.Vector3();
  const black = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
  const add = makePass('uniform sampler2D tMask; uniform vec4 uPick; in vec2 vUv; out vec4 o; void main() { o = uPick * texture(tMask, vUv).r; }',
    { tMask: { value: mask.texture }, uPick: { value: new THREE.Vector4() } },
    { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
  const spread = (n, k) => (0.5 + (n + 1) * k) % 1;                 // 少ない点でも偏らない並び（R2列）
  const onFace = ({ face }) => (u, v) => face.localToWorld(at.set((u - 0.5) * face.geometry.parameters.width, (v - 0.5) * face.geometry.parameters.height, 0));
  const inRoom = (u, v) => { const r = Math.sqrt(u), a = v * Math.PI * 2; return at.set(r * Math.cos(a), Math.sqrt(Math.max(0.02, 1 - u)), r * Math.sin(a)).multiplyScalar(span * 5); };   // 真上ほど多く配る
  scene.updateMatrixWorld();
  stand.overrideMaterial = black; stand.add(object);
  const { r, g, b } = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(), shadows = renderer.shadowMap.enabled;
  renderer.shadowMap.enabled = false;
  renderer.setRenderTarget(baked); renderer.setClearColor(0x000000, 0); renderer.clear();
  renderer.setClearColor(0xffffff, 1);
  [...lit.slice(0, 3).map((lamp, i) => [onFace(lamp), i]), [inRoom, 3]].forEach(([place, channel]) => {
    add.uniforms.uPick.value.setScalar(0).setComponent(channel, 1 / times);
    for (let n = 0; n < times; n++) {
      // 光の位置から、台の正方形だけがちょうど入るように見下ろす。写った物の形が、そのまま影になる
      const { x, y, z } = place(spread(n, 0.7548776662), spread(n, 0.569840291)), near = 0.004, k = near / y;
      eye.matrixWorld.makeBasis(V(1, 0, 0), V(0, 0, -1), V(0, 1, 0)).setPosition(x, y, z);
      eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
      eye.matrixAutoUpdate = eye.matrixWorldAutoUpdate = false;
      eye.projectionMatrix.makePerspective((-half - x) * k, (half - x) * k, (half + z) * k, (z - half) * k, near, y * 0.9995);
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
      renderer.setRenderTarget(mask); renderer.clear(); renderer.render(stand, eye);
      drawPass(add, baked);
    }
  });
  if (parent) parent.add(object); else stand.remove(object);
  renderer.setRenderTarget(null); renderer.setClearColor(new THREE.Color(r, g, b), alpha); renderer.shadowMap.enabled = shadows;
  [mask, add, black].forEach((o) => o.dispose());
  return { texture: baked.texture, span };
}
/** 台の材質に、焼き込んだ影を付ける。台のcastShadowとreceiveShadowは切っておく。litの照明は、ほかの影を落とす照明より先に置く */
function withShadows(material, { texture, span }) {
  return forProduct(material, (s) => {
    s.uniforms.tBaked = { value: texture };
    s.vertexShader = 'varying vec2 vBake;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 onStand = modelMatrix * vec4(position, 1.0);
      vBake = vec2(onStand.x, -onStand.z) / ${span.toFixed(4)} + 0.5;`);
    s.fragmentShader = 'uniform sampler2D tBaked; varying vec2 vBake;\n' + s.fragmentShader
      .replace('#include <lights_fragment_begin>', `vec2 inside = step(abs(vBake - 0.5), vec2(0.5));
        vec4 baked = mix(vec4(1.0), texture2D(tBaked, vBake), inside.x * inside.y);
        ` + THREE.ShaderChunk.lights_fragment_begin.replace(/getSpotLightInfo\([^;]*;/, `$&
        #if UNROLLED_LOOP_INDEX < 3
          directLight.color *= baked[ UNROLLED_LOOP_INDEX ];
        #endif`))
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= baked.a; reflectedLight.indirectSpecular *= baked.a;\n#ifdef USE_CLEARCOAT\n  clearcoatSpecularIndirect *= baked.a;\n#endif');
  });
}

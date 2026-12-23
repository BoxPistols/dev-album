// ---- 海底の景色：砂、岩、消波ブロック、海草、魚の群れ、漂う粒 ----
const reefRandom = seededRandom(11), pick = (a, b) => a + reefRandom() * (b - a);   // aからbまでの、種を固定した乱数
const bump = (x, z) => Math.sin(x * 0.21 + Math.sin(z * 0.17) * 1.3) * Math.cos(z * 0.19 + Math.sin(x * 0.11));
const groundY = (x, z) => -FOCUS + bump(x, z) * 0.5 + bump(x * 2.7 + 4, z * 2.7) * 0.14;   // 海底の高さ
const seabedGrid = LIGHT ? 160 : 260;
const seabed = new THREE.PlaneGeometry(2, 2, seabedGrid, seabedGrid).rotateX(-Math.PI / 2);
{
  const p = seabed.attributes.position, wide = (v) => Math.sign(v) * Math.abs(v) ** 1.9 * 80;   // 中央ほど格子を細かくする
  for (let i = 0; i < p.count; i++) {
    const x = wide(p.getX(i)), z = wide(p.getZ(i));
    p.setXYZ(i, x, groundY(x, z), z);
  }
  seabed.computeVertexNormals();
}
const sand = new THREE.Mesh(seabed, deepMaterial(`
  out vec3 vW, vN;
  void main() { vW = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`, `
  in vec3 vW, vN;
  // 砂の高さ：細かな波模様の山はとがり、谷は丸い
  float grain(vec2 p) {
    vec4 w = textureLod(tNoise, vec3(p * 0.045, 0.3), 0.0);
    float a = dot(p, vec2(0.83, 0.55)) * 26.0 + (w.a - 0.5) * 34.0 + (w.g - 0.5) * 12.0;
    float crest = 1.0 - abs(sin(a * 0.5));
    return crest * crest * 0.026 * smoothstep(0.35, 0.6, w.r + 0.2) + textureLod(tNoise, vec3(p * 1.9, 0.7), 0.0).b * 0.016;
  }
  void main() {
    float dist = distance(vW, cameraPosition), e = 0.012 + dist * 0.0012, h = grain(vW.xz);
    vec2 g = vec2(grain(vW.xz + vec2(e, 0.0)) - h, grain(vW.xz + vec2(0.0, e)) - h) / e;
    vec3 n = normalize(vN + vec3(-g.x, 0.0, -g.y) * exp(-dist * 0.05) * 1.3);
    float tint = textureLod(tNoise, vec3(vW.xz * 0.11, 0.55), 0.0).g, shell = textureLod(tNoise, vec3(vW.xz * 3.1, 0.2), 0.0).b;
    vec3 albedo = mix(vec3(0.34, 0.29, 0.2), vec3(0.6, 0.53, 0.4), clamp(h * 24.0 + tint * 0.5, 0.0, 1.0));
    albedo *= 0.82 + 0.36 * smoothstep(0.45, 0.8, shell);
    o = vec4(throughWater(surface(albedo, vW, n, 0.0), vW), dist);
  }`));
sand.frustumCulled = false;

// 岩とコンクリート：上を向いた面ほど藻が付き、くぼみは暗い
const solid = deepMaterial(`
  in vec3 aTint; out vec3 vW, vN, vTint;
  void main() { vW = position; vN = normal; vTint = aTint; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`, `
  in vec3 vW, vN, vTint;
  float rough3(vec3 p) { return textureLod(tNoise, p * 0.31, 0.0).g * 0.6 + textureLod(tNoise, p * 1.3 + 0.4, 0.0).b * 0.4; }
  void main() {
    float dist = distance(vW, cameraPosition), e = 0.02 + dist * 0.001, h = rough3(vW);
    vec3 g = vec3(rough3(vW + vec3(e, 0.0, 0.0)), rough3(vW + vec3(0.0, e, 0.0)), rough3(vW + vec3(0.0, 0.0, e))) - h;
    vec3 n = normalize(normalize(vN) - g / e * 0.09);
    float weed = smoothstep(0.35, 0.75, n.y * 0.55 + textureLod(tNoise, vW * 0.17 + 0.2, 0.0).a * 0.75);
    vec3 algae = mix(vec3(0.09, 0.13, 0.045), vec3(0.26, 0.17, 0.07), textureLod(tNoise, vW * 0.43, 0.0).a);
    vec3 albedo = mix(vTint * (0.55 + 0.7 * h), algae * (0.6 + 0.9 * h), weed * 0.85);
    float spot = smoothstep(0.73, 0.8, textureLod(tNoise, vW * 2.3, 0.0).b);          // フジツボや石灰藻の、明るい点
    albedo = mix(albedo, vec3(0.62, 0.55, 0.52), spot * 0.55);
    o = vec4(throughWater(surface(albedo, vW, n, 0.1), vW), dist);
  }`);
const solids = [];
function putSolid(geometry, tint) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  const list = new Float32Array(flat.attributes.position.count * 3);
  for (let i = 0; i < list.length; i++) list[i] = tint[i % 3];
  flat.setAttribute('aTint', new THREE.BufferAttribute(list, 3));
  solids.push(flat);
}
let thingCount = 0;
const putThing = (x, y, z, r) => { if (thingCount < THINGS) deepUniforms.uThings.value[thingCount++].set(x, y, z, r); };

// 岩：球の表面を、なめらかな凹凸で押し引きする
function putRock(x, z, size) {
  const g = new THREE.IcosahedronGeometry(1, LIGHT ? 9 : 14), p = g.attributes.position, v = new THREE.Vector3();
  const seed = reefRandom() * 40, flat = pick(0.55, 0.8), long = pick(0.8, 1.3), turn = reefRandom() * 7, y = groundY(x, z);
  const swell = ({ x: a, y: b, z: c }, f) =>
    Math.sin(a * f + seed) * Math.sin(b * f * 1.1 + seed * 1.7) * Math.sin(c * f * 0.9 + seed * 2.3 + a * f * 0.5);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let k = 1;
    for (let o = 0, f = 1.3, a = 0.26; o < 4; o++, f *= 2.1, a *= 0.52) {   // 細かさを約2倍、強さを約半分にして4回重ねる
      k += a * swell(v, f);
      v.x += 0.13;                                                         // 重ねる凹凸の位置を、回ごとに少しずらす
    }
    v.fromBufferAttribute(p, i).multiplyScalar(k * size);
    v.x *= long; v.y *= flat;
    const cos = Math.cos(turn), sin = Math.sin(turn);
    p.setXYZ(i, v.x * cos - v.z * sin + x, v.y + y + size * flat * 0.35, v.x * sin + v.z * cos + z);
  }
  g.computeVertexNormals();
  putSolid(smoothNormals(g), [0.3, 0.27, 0.24]);
  putThing(x, y + size * flat * 0.3, z, size * 0.92);
}
// 頂点を共有しない形の法線を、同じ位置どうしで平均して、なめらかにする
function smoothNormals(g) {
  const p = g.attributes.position, n = g.attributes.normal, sums = new Map(), one = new THREE.Vector3();
  const key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((q) => q.toFixed(3)).join();
  for (let i = 0; i < p.count; i++) {
    const sum = sums.get(key(i)) || new THREE.Vector3();
    sums.set(key(i), sum.add(one.fromBufferAttribute(n, i)));
  }
  for (let i = 0; i < p.count; i++) {
    one.copy(sums.get(key(i))).normalize();
    n.setXYZ(i, one.x, one.y, one.z);
  }
  return g;
}
// 消波ブロック：4本の足を、中心から等しい角度で伸ばす
const LEG_SHAPE = [[0, 0], [0.46, 0], [0.4, 0.55], [0.34, 1.04], [0.29, 1.12], [0, 1.12]].map(([r, y]) => new THREE.Vector2(r, y));
const LEG_WAYS = [[0, 1, 0], [0.943, -0.333, 0], [-0.471, -0.333, 0.816], [-0.471, -0.333, -0.816]].map((d) => new THREE.Vector3(...d));
function putBlock(x, y, z, size) {
  const up = new THREE.Vector3(0, 1, 0), angle = () => reefRandom() * 6;
  const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(angle(), angle(), angle()));
  for (const way of LEG_WAYS) {
    const leg = new THREE.LatheGeometry(LEG_SHAPE, 20);
    leg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, way).premultiply(turn));
    putSolid(leg.scale(size, size, size).translate(x, y, z), [0.42, 0.42, 0.39]);
  }
  putThing(x, y, z, size * 0.85);
}
// 岩とブロックを1つの形にまとめる。描画の命令が1回で済む
function mergeSolids() {
  const total = solids.reduce((sum, g) => sum + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'aTint']) {
    const list = new Float32Array(total * 3);
    let at = 0;
    for (const g of solids) { list.set(g.attributes[name].array, at); at += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(list, 3));
  }
  return out;
}

// ---- 海草（アマモ）：1枚の細長い葉を、位置と長さを変えて並べる。根元は動かず、先ほど大きく揺れる ----
function seagrass(count, spots) {
  const g = new THREE.InstancedBufferGeometry(), blade = new THREE.PlaneGeometry(1, 1, 1, 7).translate(0, 0.5, 0);
  g.index = blade.index;
  g.setAttribute('position', blade.attributes.position);
  const at = new Float32Array(count * 4), look = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const [cx, cz, r] = spots[i % spots.length], a = reefRandom() * Math.PI * 2, d = reefRandom() ** 0.62 * r * pick(0.7, 1.25);
    const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d * 0.8;
    at.set([x, groundY(x, z) - 0.03, z, reefRandom() * Math.PI], i * 4);                                        // 根元の位置と、葉の向き
    look.set([pick(0.3, 1.05) * Math.max(0.35, 1 - 0.5 * d / r), pick(0.007, 0.013), reefRandom()], i * 3);     // 長さ、幅、葉ごとの違い
  }
  g.setAttribute('iAt', new THREE.InstancedBufferAttribute(at, 4));
  g.setAttribute('iLook', new THREE.InstancedBufferAttribute(look, 3));
  g.instanceCount = count;
  const mesh = new THREE.Mesh(g, deepMaterial(`
    in vec4 iAt; in vec3 iLook; out vec3 vW, vN; out vec2 vLeaf;
    void main() {
      float h = position.y, t = uTime;                                                 // hは根元が0、先が1
      float far = distance(iAt.xyz, cameraPosition);
      // うねりに合わせて往復する流れ
      float sway = 0.32 + 0.34 * sin(t * 0.8 + iAt.x * 0.55 + iAt.z * 0.4);
      sway += 0.14 * sin(t * 1.9 + iLook.z * 9.0);
      vec2 flow = vec2(0.7, 0.45) * sway + (iLook.z - 0.5) * vec2(0.35, -0.3);
      vec2 lean = flow * h * h * iLook.x;
      vec2 side = vec2(cos(iAt.w), sin(iAt.w)) * iLook.y;
      side *= (1.0 + far * 0.09) * (1.0 - 0.75 * pow(h, 3.0));                         // 先ほど細い
      vW = iAt.xyz + vec3(lean.x, h * iLook.x * (1.0 - 0.28 * dot(flow, flow) * h), lean.y);
      vW.xz += side * position.x * 2.0;
      vN = normalize(vec3(-side.y, 0.25 + 0.5 * h * length(flow), side.x));
      vLeaf = vec2(h, iLook.z);
      gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
    }`, `
    in vec3 vW, vN; in vec2 vLeaf;
    void main() {
      vec3 n = normalize(vN);
      if (dot(n, cameraPosition - vW) < 0.0) n = -n;                                   // 裏から見た葉は、法線を手前へ向ける
      vec3 leaf = mix(vec3(0.045, 0.075, 0.02), vec3(0.13, 0.17, 0.05), vLeaf.x) * (0.55 + 0.9 * vLeaf.y);
      leaf = mix(leaf, vec3(0.28, 0.22, 0.1), smoothstep(0.75, 1.0, vLeaf.x) * vLeaf.y * 0.7);
      vec2 k = shade(vW, vec3(0.0, 1.0, 0.0));
      float deepIn = mix(0.25, 1.0, vLeaf.x);                                          // 根元ほど、周りの葉に隠れて暗い
      vec3 sun = sunAt(vW, 0.0) * k.x * deepIn / 3.14159;
      float front = max(dot(n, uSunWater), 0.0), back = max(dot(-n, uSunWater), 0.0);
      vec3 c = leaf * (sun * front + skyAtDepth(vW.y) * k.y * deepIn * 0.8);
      c += leaf * vec3(1.15, 1.35, 0.5) * sun * back * 0.8;                            // 葉を透ける光は、黄緑に見える
      o = vec4(throughWater(c, vW), distance(vW, cameraPosition));
    }`, { side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  return mesh;
}

// ---- 魚：1匹の形を1つだけ作り、位置と動きは頂点シェーダーで決める ----
function fishGeometry() {
  const ROUND = 12, pos = [], fin = [], index = [];
  // 頭から尾へ、位置（0〜1）と体の高さの半分
  const shape = [[0, 0.006], [0.03, 0.035], [0.1, 0.067], [0.22, 0.098], [0.38, 0.112], [0.55, 0.098], [0.72, 0.062], [0.88, 0.028], [1, 0.02]];
  for (const [s, h] of shape) {
    for (let j = 0; j < ROUND; j++) {
      const a = j / ROUND * Math.PI * 2;
      pos.push(Math.sin(a) * h * 0.46, Math.cos(a) * h, 0.5 - s);
      fin.push(0);
    }
  }
  for (let i = 0; i < shape.length - 1; i++) for (let j = 0; j < ROUND; j++) {
    const a = i * ROUND + j, b = i * ROUND + (j + 1) % ROUND;
    index.push(a, b, a + ROUND, b, b + ROUND, a + ROUND);                              // 外から見て反時計回り
  }
  const plate = (...points) => {
    const from = pos.length / 3;
    points.forEach(([y, z]) => { pos.push(0, y, z); fin.push(1); });
    for (let i = 1; i < points.length - 1; i++) index.push(from, from + i, from + i + 1);
  };
  plate([0, -0.47], [0.02, -0.5], [0.13, -0.66], [0.03, -0.57], [0, -0.555]);          // 尾びれの上半分と下半分
  plate([0, -0.47], [0, -0.555], [-0.03, -0.57], [-0.13, -0.66], [-0.02, -0.5]);
  plate([0.105, 0.14], [0.165, 0.05], [0.13, -0.03], [0.085, -0.1]);                   // 背びれ
  plate([-0.09, -0.02], [-0.07, -0.16], [-0.115, -0.1]);                               // 尻びれ
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aFin', new THREE.Float32BufferAttribute(fin, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
function fishSchool(count, { center, radius, size, speed }) {
  const g = fishGeometry(), at = new Float32Array(count * 4), look = new Float32Array(count * 2);
  const bell = () => (reefRandom() + reefRandom() + reefRandom() - 1.5) / 1.5;         // 群れの中心ほど多い
  for (let i = 0; i < count; i++) {
    at.set([bell() * 0.85, bell() * radius * 0.34, bell() * 0.95, reefRandom() * 6.28], i * 4);   // 進み具合、輪の内外、上下、魚ごとの違い
    look.set([size * pick(0.75, 1.15), pick(0.9, 1.12)], i * 2);                                  // 体の長さ、尾を振る速さ
  }
  g.setAttribute('iAt', new THREE.InstancedBufferAttribute(at, 4));
  g.setAttribute('iLook', new THREE.InstancedBufferAttribute(look, 2));
  g.instanceCount = count;
  const mesh = new THREE.Mesh(g, deepMaterial(`
    in vec4 iAt; in vec2 iLook; in float aFin; uniform vec4 uHome; uniform float uSpeed;
    out vec3 vW, vN, vBody; out float vFin;
    // 群れの通り道。輪をゆがめて、上下にもゆっくり動かす
    vec3 way(float a) {
      float r = uHome.w * (1.0 + 0.22 * sin(a * 2.0 + 1.0)) + iAt.y, t = uTime, k = iAt.w;
      vec3 wander = vec3(sin(t * 0.7 + k), sin(t * 0.53 + k * 2.0), cos(t * 0.61 + k * 3.0)) * 0.09;
      return uHome.xyz + vec3(cos(a) * r, iAt.z + 0.45 * sin(a * 3.0), sin(a) * r * 0.75) + wander;
    }
    void main() {
      float a = uTime * uSpeed / uHome.w + iAt.x, beat = uTime * (7.0 + 3.0 * iLook.y) + iAt.w;
      vec3 c = way(a), f = normalize(way(a + 0.03) - c);                               // 少し先の位置へ、頭を向ける
      vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), f)), top = cross(f, side);
      vec3 p = position, n = normal; float tail = 0.5 - p.z;                           // tailは頭が0、尾の付け根が1
      float bend = 0.085 * tail * tail, k = p.z * 7.0 + beat;                          // 体の波は、頭から尾へ送られながら大きくなる
      p.x += sin(k) * bend; n.z -= n.x * cos(k) * bend * 7.0;
      vBody = position; vFin = aFin;
      vW = c + (side * p.x + top * p.y + f * p.z) * iLook.x;
      vN = side * n.x + top * n.y + f * n.z;
      gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
    }`, `
    in vec3 vW, vN, vBody; in float vFin;
    void main() {
      vec3 n = normalize(vN), d = normalize(vW - cameraPosition);
      if (vFin > 0.5 && dot(n, d) > 0.0) n = -n;                                       // ひれは薄い板なので、見えている側へ向ける
      float high = vBody.y / 0.11, scales = 0.85 + 0.15 * sin(vBody.z * 190.0) * sin(vBody.y * 260.0);
      float side = 1.0 - smoothstep(0.1, 0.55, high);                                  // 背は暗く、腹は銀色
      vec3 albedo = mix(vec3(0.045, 0.085, 0.1), vec3(0.5, 0.54, 0.54), side) * scales;
      albedo = mix(albedo, vec3(0.5, 0.42, 0.12), 0.45 - 0.45 * smoothstep(0.0, 0.12, abs(high - 0.32)));   // 体側の黄色い帯
      float eye = length(vec2(vBody.z - 0.425, vBody.y - 0.012));
      albedo = mix(vec3(0.6), albedo, smoothstep(0.014, 0.017, eye));                  // 白目と、黒い瞳
      albedo = mix(vec3(0.01), albedo, smoothstep(0.009, 0.011, eye));
      if (vFin > 0.5) albedo = vec3(0.16, 0.17, 0.13);
      vec3 c = surface(albedo, vW, n, vFin > 0.5 ? 0.9 : 0.2);
      vec3 r = reflect(d, n), h = normalize(uSunWater - d);                            // 銀色のうろこは、周りの水を鏡のように映す
      float shine = side * (1.0 - vFin) * 0.55;
      c = mix(c, openWater(vW.y, r) * 1.6, shine);
      float tight = 1.0 / (1.0 + 20.0 * length(fwidth(n)));                            // 小さく写る魚は、光る点を広げて弱める
      c += sunAt(vW, 0.5) * pow(max(dot(n, h), 0.0), 60.0 * tight) * tight * 1.6 * (shine + 0.05);
      o = vec4(throughWater(c, vW), distance(vW, cameraPosition));
    }`, {
    side: THREE.DoubleSide,
    uniforms: { uHome: { value: new THREE.Vector4(...center, radius) }, uSpeed: { value: speed } },
  }));
  mesh.frustumCulled = false;
  return mesh;
}

// ---- 漂う粒（マリンスノー）：カメラの周りの箱の中だけに置き、はみ出した粒は反対側から入れ直す ----
function marineSnow(count) {
  const at = Float32Array.from({ length: count * 3 }, () => reefRandom()), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(at, 3));
  const mesh = new THREE.Points(g, deepMaterial(DEEP_GLSL + `
    uniform float uHigh; out vec3 vC;
    void main() {
      vec3 box = vec3(11.0, 7.0, 11.0), drift = vec3(0.05, -0.035, 0.03) * uTime + sin(uTime * 0.4 + position.zxy * 40.0) * 0.12;
      vec3 p = mod(position * box + drift - cameraPosition, box) - box * 0.5 + cameraPosition;
      vec4 v = viewMatrix * vec4(p, 1.0); float dist = -v.z, big = 0.004 + 0.007 * fract(position.x * 91.7);
      gl_Position = projectionMatrix * v;
      gl_PointSize = clamp(big * uHigh / max(dist, 0.1), 1.2, 9.0);
      vec3 d = normalize(p - cameraPosition);
      float fade = smoothstep(0.35, 1.2, dist) * (1.0 - smoothstep(3.0, 5.5, dist)) * step(p.y, -0.1);
      vC = (sunAt(p, 1.0) * (0.03 + forward(dot(d, uSunWater)) * 0.25) + skyAtDepth(p.y) * 0.1) * exp(-lost() * dist) * fade;
    }`, `
    in vec3 vC;
    void main() { float r = length(gl_PointCoord - 0.5) * 2.0; o = vec4(vC * (1.0 - smoothstep(0.2, 1.0, r)), 0.0); }`, {
    uniforms: { uHigh: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  }));
  mesh.frustumCulled = false;
  mesh.onBeforeRender = () => { mesh.material.uniforms.uHigh.value = hdr.height * camera.projectionMatrix.elements[5]; };
  return mesh;
}

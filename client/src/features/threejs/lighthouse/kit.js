// ---- 模型を作る道具：塗料と素材、物の置き方、角を丸めた円柱 ----
const { MeshStandardMaterial, MeshPhysicalMaterial, Vector2, Vector3 } = THREE;
const relief = (n) => new Vector2(n, n);                 // 凹凸の画像をどれだけ効かせるか
const paint = {
  white: new MeshStandardMaterial({ color: 0xf1ece2, ...plaster, normalScale: relief(0.5) }),
  red: new MeshPhysicalMaterial({
    color: 0xb02a20, ...plaster, normalScale: relief(0.4), clearcoat: 0.35, clearcoatRoughness: 0.35,
  }),
  roof: new MeshPhysicalMaterial({
    color: 0x9c1f18, roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.18,
  }),
  stone: new MeshStandardMaterial({ color: 0xb9b2a6, roughness: 0.9, ...stone, normalScale: relief(0.9) }),
  wood: new MeshPhysicalMaterial({
    color: 0x8a5836, roughness: 0.5, ...wood, normalScale: relief(0.35),
    clearcoat: 0.5, clearcoatRoughness: 0.3,
  }),
  iron: new MeshStandardMaterial({ color: 0x24292d, roughness: 0.42, metalness: 0.7 }),
  brass: new MeshStandardMaterial({ color: 0xd8a648, roughness: 0.22, metalness: 1 }),
  pane: new MeshStandardMaterial({ color: 0x0c1216, roughness: 0.06 }),
  glass: new MeshPhysicalMaterial({
    roughness: 0.02, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false,
  }),
  lamp: new MeshStandardMaterial({
    color: 0xfff2d0, roughness: 0.3, emissive: 0xffc765, emissiveIntensity: 1.4,
  }),
};
// 形と素材から物を作り、親の中の決まった位置に置く
function put(parent, shape, material, x, y, z) {
  const part = new THREE.Mesh(shape, material);
  part.position.set(x, y, z);
  part.castShadow = part.receiveShadow = material !== paint.glass;
  parent.add(part);
  return part;
}
// 同じ柱を、輪の上に等間隔で並べる。InstancedMeshなので、何本でも1回の命令で描ける
function ring(parent, shape, material, count, r, y) {
  const posts = new THREE.InstancedMesh(shape, material, count), at = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const a = i / count * 2 * Math.PI;
    posts.setMatrixAt(i, at.makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  posts.castShadow = true;
  parent.add(posts);
}
// 角を丸めた円柱。本物の物の角は必ず少し丸く、そこに細い光の線が乗る
// wideとtallは、模様の画像1枚が覆う長さ
function drum(top, bottom, height, round = 0.012, wide = 0.9, tall = 0.9) {
  const outline = [new Vector2(0, -height / 2)];         // 断面の線。これを軸のまわりに1周させる
  const corner = (r, y, from) => {
    for (let k = 0; k <= 4; k++) {
      const a = from + k / 4 * Math.PI / 2;
      outline.push(new Vector2(r + Math.cos(a) * round, y + Math.sin(a) * round));
    }
  };
  corner(bottom - round, round - height / 2, -Math.PI / 2);
  corner(top - round, height / 2 - round, 0);
  outline.push(new Vector2(0, height / 2));
  const shape = new THREE.LatheGeometry(outline, 96);
  // 模様を貼る位置：横は1周の長さ、縦は断面の線に沿った長さで決める
  const { uv } = shape.attributes, around = Math.max(1, Math.round(2 * Math.PI * bottom / wide));
  let far = -bottom;
  const along = outline.map((p, i) => (far += i && p.distanceTo(outline[i - 1])) / tall);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * around, along[i % outline.length]);
  return shape;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const hoop = (r, thick) => new THREE.TorusGeometry(r, thick, 12, 128).rotateX(Math.PI / 2);
// 扉の上の丸い所：半分だけの円柱を、こちらへ向けて立てる
const arch = (r, d) => new THREE.CylinderGeometry(r, r, d, 48, 1, false, Math.PI / 2, Math.PI)
  .rotateX(Math.PI / 2);

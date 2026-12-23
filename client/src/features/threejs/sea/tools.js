// ---- 物を作る道具：なめらかな面・その場で描いた模様・塗装。太陽や空が無い場面でも使える ----
const lerp = THREE.MathUtils.lerp, smooth = THREE.MathUtils.smoothstep, clamp01 = (x) => THREE.MathUtils.clamp(x, 0, 1), V = (x, y, z) => new THREE.Vector3(x, y, z);
// 2つの数(u, v)から点を返す関数を、なめらかな面にする。点の後ろに2つ足すと、模様を貼る位置になる。skipがtrueを返す所は、くり抜く
function surface(nu, nv, point, skip = () => false) {
  const pos = [], uv = [], index = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const p = point(i / nu, j / nv);
    pos.push(p[0], p[1], p[2]); uv.push(p[3] ?? i / nu, p[4] ?? j / nv);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    if (skip((i + 0.5) / nu, (j + 0.5) / nv)) continue;
    const a = j * (nu + 1) + i, b = a + nu + 1;
    index.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
function addTo(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
function canvasTexture(w, h, draw, options = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return Object.assign(t, options);
}
const glossy = (values) => new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide, ...values });
const matte = (color, roughness = 0.7, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

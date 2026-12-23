// 灯台の模型を、GLBに書き出せる形にまとめる。lighthouse/model.jsの後につないで動かす（scripts/build-models.mjs）。
// 撮影台に置くための木の円盤を外し、同じ素材の部品を1つの形につなぐ。描く命令の回数が、素材の数だけになる。
const byMaterial = new Map(), at = new THREE.Matrix4();
lighthouse.updateMatrixWorld(true);
lighthouse.traverse((part) => {
  if (!part.isMesh || part.geometry === board || part === lamp) return;
  const count = part.isInstancedMesh ? part.count : 1;
  for (let i = 0; i < count; i++) {
    if (part.isInstancedMesh) part.getMatrixAt(i, at);
    else at.identity();
    const shape = (part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone()).applyMatrix4(at.premultiply(part.matrixWorld));
    for (const key of Object.keys(shape.attributes)) if (!['position', 'normal', 'uv'].includes(key)) shape.deleteAttribute(key);
    byMaterial.set(part.material, [...(byMaterial.get(part.material) ?? []), shape]);
  }
});
const names = Object.fromEntries(Object.entries(paint).map(([name, material]) => [material.uuid, name]));
const tower = new THREE.Group();
tower.name = 'Lighthouse';
for (const [material, shapes] of byMaterial) {
  material.name = names[material.uuid];
  const mesh = new THREE.Mesh(mergeGeometries(shapes), material);
  mesh.name = material.name[0].toUpperCase() + material.name.slice(1);
  tower.add(mesh);
}
paint.lamp.name = 'lamp';
lamp.name = 'Lamp';
tower.add(lamp);
tower.position.y = -0.14;                                // 外した円盤の厚みだけ下げて、石の土台の底を0にそろえる
globalThis.built = { model: tower, clips: [] };

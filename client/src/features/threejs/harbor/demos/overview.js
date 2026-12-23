// ---- 組み立て：このあとのページで作る物を、段階ごとに重ねる ----
setFloor(BASE_Y);
Object.assign(view, { theta: 4.2, phi: 1 });             // 沖の側から、港と町を見る
fitView(SIZE, 0.6, BASE_Y);
// 色を塗る前の、石こうのような材質
const clay = new THREE.MeshStandardMaterial({ color: 0xcfcbc2, roughness: 0.95 });
const painted = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
const terrain = buildTerrain(painted), sides = buildSides();
paintByDepth(terrain.geometry);
scene.add(terrain, sides);

const params = { step: 5 };
listen(params, ({ step }) => {
  terrain.material = step >= 2 ? painted : clay;          // 段階2：水深を色にする
  painted.aoMapIntensity = step >= 3 ? 1 : 0;             // 段階3：影と、くぼみの暗さ
  sun.castShadow = step >= 3;
  sun.intensity = step >= 3 ? 2.5 : 1.2;
  waterTop.visible = waterSide.visible = step >= 4;       // 段階4：透ける水
  land.visible = step >= 5;                               // 段階5：岸の町と船
  renderer.shadowMap.needsUpdate = true;
});

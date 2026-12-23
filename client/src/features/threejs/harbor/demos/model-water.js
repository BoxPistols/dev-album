// ---- 組み立て：海底を砂の1色で塗り、青さがすべて水から来るようにする ----
setFloor(BASE_Y);
const sandy = new THREE.MeshStandardMaterial({ color: 0xd8c9a3, roughness: 0.9 });
scene.add(buildTerrain(sandy), buildSides());

// 水の上に出ている物の材質（land.jsのabove）。描く順を切り替えられるように、集めておく
const aboveWater = new Set();
land.traverse(({ material }) => { if (material?.transparent) aboveWater.add(material); });

const params = { clarity: 25, ripple: 0.16, thickness: true, after: true };
listen(params, (p) => {
  // 透明さ（m）を、高さを伸ばした模型の長さに直す
  const clarity = p.clarity * EXAG / M_PER_UNIT;
  waterMat.attenuationDistance = sideMat.attenuationDistance = clarity;
  rippleHeight.value = p.ripple;
  // 厚みの画像を外すと、どこも同じ厚みの水になる
  const map = p.thickness ? thickMap : null;
  if (waterMat.thicknessMap !== map) {
    waterMat.thicknessMap = map;
    waterMat.needsUpdate = true;       // 画像の有無が変わったら、シェーダーを作り直す
  }
  // 透明な物の印を外すと、水より先に描かれ、水が透かして見せる画像に入る
  aboveWater.forEach((material) => { material.transparent = p.after; });
});

// 港の入口を、沖から見下ろす
Object.assign(view, { r: 4.2, theta: Math.PI - 0.95, phi: 1.12, minR: 2.5 });
view.target.set(-0.75, -0.1, 1);
placeCamera();

// ---- 読み取り欄：画面の中央の水面を、どの角度で見ているか ----
const readout = document.createElement('div');
readout.style.cssText = `position: fixed; right: 10px; top: 10px; padding: 6px 12px;
  background: rgba(255, 255, 255, 0.86); border-radius: 8px;
  color: #22333b; font: 12px/1.6 system-ui, sans-serif;`;
document.body.appendChild(readout);
onFrame.push(() => {
  // フレネルの近似式：真上なら2％で、斜めから見るほど100％に近づく
  const mirror = 0.02 + 0.98 * (1 - Math.cos(view.phi)) ** 5;
  const angle = Math.round(view.phi * 180 / Math.PI);
  const text = `真上から${angle}度・空が映る割合${Math.round(mirror * 100)}％`;
  if (readout.textContent !== text) readout.textContent = text;
});

// ---- 組み立て：光を1つずつ足し、何が読めるようになるかを見比べる ----
setFloor(BASE_Y);
const flat = new THREE.MeshBasicMaterial();                       // 光を計算せず、色をそのまま
const lit = new THREE.MeshStandardMaterial({ roughness: 0.95 });  // 光を計算する
const terrain = buildTerrain(lit);
const hollow = new THREE.MeshBasicMaterial({ map: lit.aoMap });   // くぼみの画像だけを貼る
paintByDepth(terrain.geometry);
scene.add(terrain, buildSides());
Object.assign(view, { theta: 0.4, phi: 0.8 });
fitView(SIZE, -0.8, BASE_Y, 0.92);

// ---- 大きさの目安：陸の上に、物差しと方角を印刷する ----
const ink = document.createElement('canvas');
ink.width = 1024; ink.height = 440;
{
  const g = ink.getContext('2d');
  g.fillStyle = g.strokeStyle = '#1d262b';
  g.font = '84px system-ui, sans-serif'; g.textAlign = 'center'; g.lineWidth = 8;
  // 幅1024画素の画像を、4単位（400m）の幅に貼る。256画素が100mになる
  g.strokeRect(60, 140, 512, 32); g.fillRect(60, 140, 256, 32);
  ['0', '100', '200m'].forEach((s, i) => g.fillText(s, 60 + i * 256, 110));
  g.fillText(`高さは${EXAG}倍に強調`, 370, 290);
  g.fill(new Path2D('M900 60 L960 260 L900 218 L840 260 Z')); g.fillText('N', 900, 360);
}
const inkMap = new THREE.CanvasTexture(ink);
inkMap.colorSpace = THREE.SRGBColorSpace;
inkMap.anisotropy = 8;
const label = new THREE.Mesh(
  new THREE.PlaneGeometry(4, 4 * ink.height / ink.width).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ map: inkMap, transparent: true, depthWrite: false })
);
label.position.set(2.75, heightOf(NaN) + 0.005, 4.05);
label.receiveShadow = true;
scene.add(label);

// ---- 値を反映する ----
sun.intensity = 3.6;
const toward = sun.position.clone().setY(0).normalize();     // 太陽の方位。高さだけを変える
const params = {
  stage: 4, height: 30, env: 0.6, colored: true, hollowOnly: false, ground: true,
};
listen(params, ({ stage, height, env, colored, hollowOnly, ground }) => {
  terrain.material = hollowOnly ? hollow : stage >= 2 ? lit : flat;   // 段階2：陰影
  sun.castShadow = stage >= 3;                                        // 段階3：影
  lit.aoMapIntensity = stage >= 4 ? 1 : 0;                            // 段階4：くぼみの暗さ
  lit.envMapIntensity = layers.envMapIntensity = env;
  contact.visible = ground;                                           // 台の上の暗がり
  for (const m of [flat, lit]) {
    m.vertexColors = colored;
    m.color.set(colored ? 0xffffff : 0xc2c4c2);
    m.needsUpdate = true;
  }
  const h = height * Math.PI / 180;
  sun.position.copy(toward).multiplyScalar(Math.cos(h)).setY(Math.sin(h)).multiplyScalar(9.7);
  renderer.shadowMap.needsUpdate = true;
});

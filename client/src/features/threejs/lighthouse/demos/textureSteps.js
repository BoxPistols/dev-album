// ---- 灯台の足もとに寄る ----
moving = false;                                          // 値や視点が変わったときだけ、描き直す
lighthouse.rotation.y = -1.6;
function arrange() {
  const upDown = innerWidth < 640;                       // 幅の狭い枠では、画像を下に並べる
  Object.assign(view, { r: upDown ? 7.6 : 5, minR: 2.5, theta: -1.7, phi: 1.24 });
  view.target.set(0, upDown ? -0.15 : 0.6, 0);
  camera.fov = 26;
  camera.filmOffset = upDown ? 0 : -3.3;                 // 画像を並べる分だけ、灯台を右へ寄せる
  camera.updateProjectionMatrix();
  placeCamera();
}
arrange();
window.addEventListener('resize', arrange);
// 窓台は小さく、石積みの絵がまるごと縮んで入るので、漆喰に替える
lighthouse.traverse((part) => {
  if (part.material === paint.stone && part.parent !== lighthouse) part.material = paint.white;
});
// 木の画像は上下の端がつながらないので、1枚ごとに折り返して並べる
for (const map of Object.values(wood)) map.wrapT = THREE.MirroredRepeatWrapping;

// ---- 石の粗さの画像：へこみに波しぶきが残り、そこだけつやがある ----
stone.roughnessMap = paintMap((i) => {
  const wet = ramp(0.45, 0.62, broad[i] + (1 - stoneHeight[i]) * 0.12);
  const rough = 0.95 - wet * 0.7;                        // 大きいほどざらざら、小さいほどつや
  return [rough, rough, rough];
});

// ---- 石に貼る3枚を、画像のまま枠の隅に並べる ----
document.body.insertAdjacentHTML('beforeend', `
  <style>
    #sheets { position: absolute; left: 14px; top: 14px; display: grid; gap: 10px;
      font: 12px/1.6 system-ui, sans-serif; color: #20282b; pointer-events: none; }
    #sheets figure { display: flex; align-items: center; gap: 10px; margin: 0; padding: 7px;
      border-radius: 8px; background: rgba(255, 255, 255, 0.9); }
    #sheets canvas { width: 76px; height: 76px; border-radius: 4px; }
    #sheets b, #sheets span { display: block; }
    #sheets .off canvas { opacity: 0.3; }
    @media (max-width: 639px) {
      #sheets { inset: auto 8px 8px; gap: 8px; justify-content: center;
        grid-template-columns: repeat(3, minmax(0, 106px)); }
      #sheets figure { display: block; }
      #sheets canvas { width: 100%; height: auto; }
    }
  </style>
  <div id="sheets"></div>`);
const sheets = [
  ['色', 'map'], ['凹凸', 'normalMap'], ['粗さ', 'roughnessMap'],
].map(([name, key]) => {
  const card = document.createElement('figure');
  card.innerHTML = `<div><b>${name}</b>${key}<span></span></div>`;
  card.prepend(stone[key].image);                        // 材質に貼る物と同じcanvasを置く
  document.getElementById('sheets').append(card);
  return card;
});

// ---- 段階に合わせて、材質の画像を付けたり外したりする ----
const looks = [
  [paint.stone, stone], [paint.white, plaster], [paint.red, plaster], [paint.wood, wood],
].map(([material, maps]) => ({ material, maps, relief: material.normalScale.x }));
listen({ step: 3, repeat: 1, relief: 1 }, (p) => {
  for (const { material, maps, relief } of looks) {
    material.map = p.step >= 1 ? maps.map : null;
    material.normalMap = p.step >= 2 ? maps.normalMap : null;
    material.roughnessMap = p.step >= 3 ? maps.roughnessMap : null;
    material.normalScale.setScalar(relief * p.relief);
    material.needsUpdate = true;                         // 画像の有無で、色の計算が変わる
  }
  for (const map of Object.values(stone)) map.repeat.set(p.repeat, p.repeat);
  sheets.forEach((card, i) => {
    card.classList.toggle('off', p.step <= i);
    card.querySelector('span').textContent = p.step > i ? '使っている' : 'まだ使わない';
  });
  redraw();
});

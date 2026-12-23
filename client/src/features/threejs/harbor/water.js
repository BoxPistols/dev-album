// ---- 水：模型に、透ける水のかたまりを載せる ----
// 水の厚みは、計測データの水深そのもの。画像にして、物理ベースの材質へ渡す
const thick = new Uint8Array(N * N * 4);
depth.forEach((d, i) => thick.fill(Number.isNaN(d) ? 0 : 255 * d / 28, i * 4, i * 4 + 4));
const thickMap = new THREE.DataTexture(thick, N, N);
thickMap.magFilter = thickMap.minFilter = THREE.LinearFilter;
thickMap.needsUpdate = true;

// さざ波の向きを入れた画像。端と端がつながるように、周期が画像の幅の整数分の1の波だけを足す
const RIPPLE = 256, ripple = new Uint8Array(RIPPLE * RIPPLE * 4);
{
  const wavelets = Array.from({ length: 28 }, (_, i) => {
    const angle = 0.6 + (hash(i, 3) - 0.5) * 2.4, k = 2 + hash(i, 7) * 15;
    return [Math.round(Math.cos(angle) * k), Math.round(Math.sin(angle) * k), hash(i, 11) * 6.28, 0.5 / k ** 0.7];
  });
  for (let y = 0; y < RIPPLE; y++) for (let x = 0; x < RIPPLE; x++) {
    let sx = 0, sy = 0;
    for (const [kx, ky, phase, amp] of wavelets) {
      const c = Math.cos((kx * x + ky * y) / RIPPLE * 6.2832 + phase) * amp, k = Math.hypot(kx, ky) || 1;
      sx += c * kx / k; sy += c * ky / k;
    }
    ripple.set([128 + sx * 90, 128 + sy * 90, 255, 255], (y * RIPPLE + x) * 4);
  }
}
const rippleMap = new THREE.DataTexture(ripple, RIPPLE, RIPPLE);
rippleMap.wrapS = rippleMap.wrapT = THREE.RepeatWrapping;
rippleMap.magFilter = THREE.LinearFilter; rippleMap.minFilter = THREE.LinearMipmapLinearFilter;
rippleMap.generateMipmaps = true; rippleMap.anisotropy = 8; rippleMap.needsUpdate = true;

const waterTime = { value: 0 }, rippleHeight = { value: 0.16 };   // 時刻と、さざ波の傾きの強さ
const waterMat = new THREE.MeshPhysicalMaterial({
  transmission: 1, ior: 1.33, roughness: 0.05,
  thickness: 28 * EXAG / M_PER_UNIT, thicknessMap: thickMap,      // 光が水の中を進む長さ
  attenuationColor: 0x3aa6b8, attenuationDistance: 1.5,           // この長さで、この色になる
  envMapIntensity: 1.2,
});
waterMat.onBeforeCompile = (shader) => {
  Object.assign(shader.uniforms, {
    uTime: waterTime, uRipple: rippleHeight, tRipple: { value: rippleMap },
  });
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      varying vec3 vAt;
      uniform float uTime, uRipple;
      uniform sampler2D tRipple;`)
    // 面の向き：違う大きさ・違う向きへ動く2枚のさざ波を重ねる
    .replace('#include <normal_fragment_maps>', `
      vec2 slope = texture2D(tRipple, vAt.xz * 0.55 + uTime * vec2(0.013, 0.021)).xy - 0.502;
      slope += texture2D(tRipple, vAt.zx * 1.37 - uTime * vec2(0.030, 0.019)).xy - 0.502;
      vec3 up = vec3(slope.x * uRipple, 1.0, slope.y * uRipple);
      normal = normalize((viewMatrix * vec4(up, 0.0)).xyz);`);
};
const waterTop = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2), waterMat);
{ // 厚みの画像は南北の向きが地形の格子と同じなので、板のuvもそろえる
  const { position: p, uv } = waterTop.geometry.attributes;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / SIZE + 0.5, p.getZ(i) / SIZE + 0.5);
}
scene.add(waterTop);
// 模型の端で切った、水の切り口
const sideMat = waterMat.clone();
Object.assign(sideMat, { roughness: 0.08, thickness: 1.6, thicknessMap: null, side: THREE.DoubleSide });
const waterSide = new THREE.Group();
for (const at of [(k) => [N - 1 - k, 0], (k) => [0, k], (k) => [N - 1, N - 1 - k]]) {
  const line = Array.from({ length: N }, (_, k) => {
    const [ix, iz] = at(k), d = depth[iz * N + ix];
    return [across(ix), 0, across(iz), Number.isNaN(d) ? 0 : heightOf(d)];
  });
  const cut = buildWall(line, sideMat);
  cut.castShadow = false;
  waterSide.add(cut);
}
scene.add(waterSide);
onFrame.push((t) => { waterTime.value = t; });

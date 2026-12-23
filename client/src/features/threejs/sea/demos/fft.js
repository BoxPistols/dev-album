// ---- 組み立て：風を変えて、波の形を確かめる ----
const params = { wind: 9, fetch: 90, swell: 1.6, chop: true, one: false, inset: true };
listen(params, (p) => {
  setWeather({ sun: 24, azimuth: 60, cover: 0.24, wind: p.wind, fetch: p.fetch, swell: p.swell });
  assemblePass.uniforms.uChop.value = p.chop ? 1 : 0;           // 頂点を横にも動かすか
  waveUniforms.uUse.value.set(1, p.one ? 0 : 1, p.one ? 0 : 1);   // 使う画像（大・中・小）
});
makeWater();
setView({ r: 34, theta: 5.2, phi: 1.4, maxPhi: 1.5, minR: 6, maxR: 160, drift: 0 });
view.target.set(0, 1, 0);

onFrame.push((t, dt, real) => {
  updateSea(t, dt);
  placeCamera(real);
  updateBackdrop();
});

// 左下に、計算の途中の画像を3枚並べる（波の強さ → 高さ → 泡）
const insetPass = makePass(FFT_GLSL.replace('layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;', 'out vec4 o;') + `
  uniform sampler2D tH0, tDisp0; uniform float uCrest; in vec2 vUv;
  void main() {
    float i = floor(vUv.x * 3.0); vec2 p = vec2(fract(vUv.x * 3.0), vUv.y); vec3 c;
    if (i < 0.5) {                                                // 波の強さ：中心ほど長い波、外側ほど短い波。向きは波の進む向き
      ivec2 k = (ivec2((p - 0.5) * 72.0) + N) % N;
      c = mix(vec3(0.02, 0.05, 0.10), vec3(1.0, 0.86, 0.52), clamp(log(length(texelFetch(tH0, k, 0).xy) * 400.0 + 1.0) * 0.3, 0.0, 1.0));
    } else if (i < 1.5) {                                         // 高さ：明るいほど高い
      c = mix(vec3(0.01, 0.05, 0.11), vec3(0.75, 0.93, 0.97), clamp(texture(tDisp0, p).y / uCrest * 0.35 + 0.45, 0.0, 1.0));
    } else c = mix(vec3(0.01, 0.05, 0.11), vec3(1.0), sqrt(texture(tDisp0, p).a));   // 泡
    vec2 e = min(p, 1.0 - p); o = vec4(mix(vec3(0.85), c, step(0.012, min(e.x, e.y))), 1.0);
  }`, { tH0: { value: spectrum }, tDisp0: waveUniforms.tDisp0, uCrest: seaUniforms.uCrest });
onScreen.push(() => {
  if (!params.inset) return;
  const size = Math.min(110, window.innerWidth * 0.2, window.innerHeight * 0.3);
  renderer.setViewport(12, 12, size * 3, size);
  drawPass(insetPass, null);
  renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
});

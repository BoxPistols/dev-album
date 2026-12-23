// ---- 組み立て：頂点シェーダーで板を波打たせ、海から切り出した水に見せる ----
// 向きと細かさの違う波を重ねる。返す値は、xが高さ、yとzが横と奥への傾き
const WAVE = `
  uniform float uTime, uAmp;
  vec3 wave(vec2 at, int count) {
    vec3 sum = vec3(0.0);
    float size = uAmp, fine = 0.9;
    for (int i = 0; i < count; i++) {
      float turn = 0.4 + 1.9 * float(i);               // 進む向き。波ごとにばらばらにする
      vec2 dir = vec2(cos(turn), sin(turn));
      float phase = dot(dir, at) * fine - uTime * sqrt(fine) * 1.4;
      float h = exp(sin(phase) - 1.0);                 // 峰がとがり、谷が平らな波
      sum += size * vec3(h - 0.47, h * cos(phase) * fine * dir);
      size *= 0.74; fine *= 1.26;                      // 次の波は、低く、細かく
    }
    return sum;
  }`;
const uniforms = { uTime: { value: 0 }, uAmp: { value: 0.3 } };
const water = new THREE.ShaderMaterial({
  uniforms,
  transparent: true,
  vertexShader: `${WAVE}
    varying vec3 vAt;
    varying float vSide;                               // 水面は0。側面は、底へ向かって1へ
    void main() {
      bool outside = max(abs(position.x), abs(position.z)) > 4.0;
      vAt = (modelMatrix * vec4(clamp(position, -4.0, 4.0), 1.0)).xyz;
      vAt.y += outside ? -4.0 : wave(vAt.xz, 9).x;      // 外側の1列は底まで下げて、側面にする
      vSide = outside ? 1.0 : 0.0;
      gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
    }`,
  fragmentShader: `${WAVE}
    varying vec3 vAt;
    varying float vSide;
    void main() {
      vec3 w = wave(vAt.xz, 16);                       // 頂点では表せない細かい波まで足す
      vec3 n = normalize(vec3(-w.y, 1.0, -w.z));       // 傾きから、面の向きを作る
      vec3 v = normalize(cameraPosition - vAt), r = reflect(-v, n);
      // 水の色：高い峰ほど、光が透けて明るい
      float thin = smoothstep(-0.9, 1.6, w.x / uAmp);
      vec3 color = mix(vec3(0.0, 0.06, 0.09), vec3(0.02, 0.3, 0.3), thin);
      // 空の映り込み：浅い角度で見る所ほど強い（フレネル）
      vec3 sky = mix(vec3(0.95, 1.1, 1.15), vec3(0.2, 0.45, 0.75), smoothstep(0.0, 0.8, r.y));
      color = mix(color, sky, 0.02 + 0.98 * pow(1.0 - max(dot(n, v), 0.0), 5.0));
      // 太陽の映り込み
      vec3 sun = normalize(vec3(-0.35, 0.5, -0.75));
      color += vec3(2.0, 1.84, 1.56) * pow(max(dot(r, sun), 0.0), 500.0);
      // 側面：深いほど暗く、透明にして、背景に溶け込ませる
      if (vSide > 0.0) color = vec3(0.16, 0.6, 0.6) * exp(-vSide * vec3(9.0, 4.0, 3.2));
      gl_FragColor = vec4(color, 1.0 - smoothstep(0.25, 1.0, vSide));
      #include <colorspace_fragment>
    }`,
});
// 8×8の水面に、側面になる1マスを四方へ足した板。1マスは0.125
const board = new THREE.PlaneGeometry(8.25, 8.25, 66, 66).rotateX(-Math.PI / 2);
scene.add(new THREE.Mesh(board, water));

// ---- 見る位置と、値の反映 ----
scene.background = new THREE.Color(0x1b2b36);
Object.assign(view, { theta: 0.55, phi: 1.08 }).target.set(0, -1.9, 0);
const stepBack = () => {
  view.r = 12 * Math.max(1, 1.35 / camera.aspect);     // 縦長の画面では、離れて見る
  placeCamera();
};
stepBack();
window.addEventListener('resize', stepBack);
listen({ amp: 0.3, wire: false }, ({ amp, wire }) => {
  uniforms.uAmp.value = amp;
  water.wireframe = wire;
});
onFrame.push((t) => { uniforms.uTime.value = t; });

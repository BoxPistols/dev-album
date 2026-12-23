// ---- 組み立て：海底の色・光・等深線・光る帯を、自分で書いたシェーダーで描く ----
const sunward = new THREE.Vector3(-0.7, 0.5, 0.3).normalize();         // 太陽のある向き
const uniforms = { uBand: { value: 12 }, uSoft: { value: true }, uSun: { value: sunward } };
const seabed = new THREE.ShaderMaterial({
  uniforms,
  vertexShader: `
    attribute float aDepth;                            // 頂点ごとの値：水深（m）
    varying float vDepth;                              // 画素へ渡す値
    varying vec3 vNormal;
    void main() {
      vDepth = aDepth;
      vNormal = transpose(inverse(mat3(modelMatrix))) * normal;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform float uBand;                               // 全体で1つの値：光らせる水深（m）
    uniform bool uSoft;
    uniform vec3 uSun;
    varying float vDepth;
    varying vec3 vNormal;
    void main() {
      // 色：砂の色から、青緑、紺へ。陸は灰色
      vec3 color = vec3(0.62, 0.5, 0.3);
      color = mix(color, vec3(0.03, 0.3, 0.34), smoothstep(0.0, 9.0, vDepth));
      color = mix(color, vec3(0.01, 0.035, 0.11), smoothstep(6.0, 26.0, vDepth));
      if (vDepth < 0.0) color = vec3(0.17);

      // 光：太陽の光と、上を向いた面ほど明るい空の光
      vec3 n = normalize(vNormal);
      float sun = max(dot(n, uSun), 0.0), sky = 0.5 + 0.5 * n.y;
      color *= sun * vec3(2.2, 1.95, 1.6) + sky * vec3(0.24, 0.32, 0.42);

      // 等深線：いちばん近い2mごとの線まで、何画素離れているか
      float level = vDepth / 2.0;
      float pixels = abs(level - round(level)) / max(fwidth(level), 0.0001);
      float clear = uSoft ? smoothstep(0.5, 1.5, pixels) : step(1.0, pixels);
      color *= mix(0.4, 1.0, clear);

      // 光る帯：uBandの深さで最も明るく、離れるほど暗くなる
      float away = abs(vDepth - uBand);
      vec3 glow = vec3(1.0, 0.3, 0.03);
      color = mix(color, glow, exp(-away * away * 8.0)) + glow * 0.35 * exp(-away * 1.2);

      gl_FragColor = vec4(color, 1.0);
      #include <colorspace_fragment>
    }`,
});
const terrain = buildTerrain(seabed);
const meters = depth.map((d) => (Number.isNaN(d) ? -1 : d));           // 陸は-1にして渡す
terrain.geometry.setAttribute('aDepth', new THREE.BufferAttribute(meters, 1));
scene.add(terrain, buildSides());

// ---- 光と台：切り口は標準の材質なので、光が要る。台には影だけを描く ----
const lamp = new THREE.DirectionalLight(0xfff0da, 2);
lamp.position.copy(sunward).multiplyScalar(12);
lamp.castShadow = renderer.shadowMap.enabled = true;
lamp.shadow.normalBias = 0.08;
Object.assign(lamp.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
const shade = new THREE.ShadowMaterial({ opacity: 0.45 });
const table = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), shade);
table.position.y = BASE_Y;
table.receiveShadow = true;
scene.add(table, lamp, new THREE.HemisphereLight(0xc8dcea, 0x4a4038, 0.8));
scene.background = new THREE.Color(0x1b2b36);
Object.assign(view, { theta: 3.9, phi: 0.92 });                        // 沖の側から、岸を見る
fitView(SIZE, 0, BASE_Y);

// ---- 値を反映する：uniformを書き換えるだけで、形も材質も作り直さない ----
let sweep = false;
listen({ band: 12, sweep: false, soft: true }, (p) => {
  uniforms.uBand.value = p.band;
  uniforms.uSoft.value = p.soft;
  sweep = p.sweep;
});
onFrame.push((t) => { if (sweep) uniforms.uBand.value = 13 + 11 * Math.sin(t * 0.6); });

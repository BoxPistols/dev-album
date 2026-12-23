// 空：背景とまわりからの光は空の画像から、日差しの色は、空と同じ大気の計算から作る
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { drawPass, hdrTarget, makePass } from "./passes";
import { AIR_GLSL } from "./sky";
import { LAND_LAYER } from "./shore";
import { useWorld } from "./World";

const vertexShader = /* glsl */ `
  out vec3 vDir;
  void main() {
    vec4 far = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0);
    vDir = transpose(mat3(viewMatrix)) * far.xyz;            // 画面のその場所から見える向き
    gl_Position = vec4(position.xy, 1.0, 1.0);               // いちばん奥に置き、物が無い所にだけ描く
  }`;

const fragmentShader = /* glsl */ `
  precision highp sampler2D;
  ${AIR_GLSL}
  uniform sampler2D tPano, tTrans; uniform vec3 uSun; uniform float uSunPower;
  in vec3 vDir; out vec4 o;
  // 周りの4×4画素からなめらかに補間する。引き伸ばした空の画像の粗さを隠す
  vec4 smoothSample(sampler2D t, vec2 uv) {
    vec2 s = vec2(textureSize(t, 0)), p = uv * s - 0.5, f = fract(p); p -= f;
    vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3;
    vec2 g0 = w0 + w1, g1 = w2 + w3, a = (p - 0.5 + w1 / g0) / s, b = (p + 1.5 + w3 / g1) / s; a.y = max(a.y, 0.5 / s.y);
    return (textureLod(t, a, 0.0) * g0.x + textureLod(t, vec2(b.x, a.y), 0.0) * g1.x) * g0.y
      + (textureLod(t, vec2(a.x, b.y), 0.0) * g0.x + textureLod(t, b, 0.0) * g1.x) * g1.y;
  }
  void main() {
    vec3 d = normalize(vDir); float below = clamp(-d.y * 8.0, 0.0, 1.0); d.y = max(d.y, 0.0005);
    vec4 s = smoothSample(tPano, skyUv(d));
    s.rgb = mix(s.rgb, textureLod(tPano, vec2(skyUv(d).x, 0.02), 6.0).rgb, below);   // 水平線より下（海を外したとき）は、ぼかした色で埋める
    // 太陽の丸い面。雲に隠れた分（s.a）だけ暗くする
    float edge = 1.0 - smoothstep(0.0060, 0.0068, acos(clamp(dot(d, uSun), -1.0, 1.0)));
    vec3 disc = textureLod(tTrans, lutUv(uSun.y, 0.02), 0.0).rgb * edge * 900.0 * smoothstep(0.35, 1.0, s.a);
    o = vec4(min((s.rgb + disc) * uSunPower, 2000.0), 1.0);
    // 画面の色への変換。後処理を通すときは、Three.jsがこの2行を「何もしない」に置き換える
    #define gl_FragColor o
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

// 物に映り込む周りの景色：上半分は空、下半分は海
const SURROUNDINGS = /* glsl */ `
  uniform sampler2D tPano; uniform float uSunPower; in vec2 vUv; out vec4 o;
  void main() {
    float a = (vUv.x - 0.5) * TAU, e = (vUv.y - 0.5) * PI;
    vec3 d = vec3(cos(a) * cos(e), sin(e), sin(a) * cos(e));
    vec3 up = textureLod(tPano, skyUv(vec3(d.x, abs(d.y), d.z)), 2.0).rgb * uSunPower;
    vec3 sea = textureLod(tPano, vec2(0.5, 0.55), 8.0).rgb * uSunPower * vec3(0.07, 0.17, 0.21);
    o = vec4(d.y > 0.0 ? up : mix(sea, up, 0.02 + 0.98 * pow(1.0 + d.y, 5.0)), 1.0);
  }`;

const REACH = 64;   // 影を落とす範囲（島の中心からの距離、m）

export default function Sky() {
  const { gl, scene } = useThree();
  const { sky, weather, time, modest } = useWorld();
  const lamp = useRef<THREE.DirectionalLight>(null);

  const { board, backdrop, around, surroundings, prefilter } = useMemo(() => ({
    board: new THREE.PlaneGeometry(2, 2),
    backdrop: new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthWrite: false, uniforms: sky.uniforms, vertexShader, fragmentShader }),
    around: hdrTarget(modest ? 256 : 512, modest ? 128 : 256),
    surroundings: makePass(AIR_GLSL + SURROUNDINGS, sky.uniforms),
    prefilter: new THREE.PMREMGenerator(gl),
  }), [gl, sky, modest]);
  const environment = useRef<ReturnType<THREE.PMREMGenerator["fromEquirectangular"]>>(null);

  useEffect(() => {
    gl.shadowMap.autoUpdate = false;                         // 影の画像は、日差しの向きか物の形が変わったときだけ作り直す
    return () => { gl.shadowMap.autoUpdate = true; };
  }, [gl]);
  useEffect(() => () => {
    // 場面を作り直したときは、次の空が先に描き始めていることがある。自分が入れた物だけを外す
    if (scene.environment === environment.current?.texture) scene.environment = null;
    environment.current?.dispose();
    environment.current = null;
    [board, backdrop, around, surroundings, prefilter].forEach((item) => item.dispose());
  }, [scene, board, backdrop, around, surroundings, prefilter]);

  useFrame(() => {
    if (!sky.update(weather, time.value) && environment.current) return;
    // 天気が変わったら、まわりからの光・日差し・影を作り直す
    drawPass(gl, surroundings, around);
    environment.current = prefilter.fromEquirectangular(around.texture, environment.current);
    scene.environment = environment.current.texture;
    lamp.current?.color.copy(sky.uniforms.uSunColor.value);
    lamp.current?.position.copy(sky.uniforms.uSun.value).multiplyScalar(200);
    gl.shadowMap.needsUpdate = true;
  }, -2);

  return (
    <>
      <mesh geometry={board} material={backdrop} frustumCulled={false} renderOrder={10} />
      <directionalLight
        ref={lamp}
        castShadow
        shadow-mapSize={modest ? [1024, 1024] : [2048, 2048]}
        shadow-normalBias={0.12}
        shadow-radius={2}
        onUpdate={(self) => self.layers.enable(LAND_LAYER)}
      >
        <orthographicCamera attach="shadow-camera" args={[-REACH, REACH, REACH, -REACH, 20, 900]} />
      </directionalLight>
    </>
  );
}

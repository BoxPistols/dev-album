// 水しぶき：波が岩に当たる所から、ときどき打ち上がる水滴と霧。動きはすべて、時刻から頂点シェーダーが計算する
import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { shoreAt } from "./terrain";
import { useWorld } from "./World";

const SPOTS = 22;   // しぶきの上がる場所の数

const vertexShader = /* glsl */ `
  in vec4 at, seed;                                          // 打ち上がる場所(xy)と岸の外向き(zw)、粒ごとの乱数
  uniform float uTime, uStrong;
  out vec2 vAt; out float vThin, vSeed, vMist;
  void main() {
    float cycle = 5.0 + 5.0 * seed.w, turn = uTime / cycle + seed.w * 7.0, life = 1.2 + 0.9 * seed.x;
    float t = max(fract(turn) * cycle - seed.y * 0.4, 0.0), age = min(t / life, 1.0);
    float power = (0.5 + 0.5 * sin(floor(turn) * 2.4 + seed.w * 40.0)) * uStrong;      // 回ごとに、勢いが違う
    vMist = step(0.8, fract(seed.x * 17.3 + seed.y * 5.1));                              // 2割は霧、残りは水滴
    vec3 away = vec3(at.z, 0.0, at.w), side = vec3(-at.w, 0.0, at.z) * (seed.x - 0.5) * 5.0;
    vec3 v = away * 2.2 * seed.y + side * 0.55 + vec3(0.0, (3.0 + 7.5 * seed.z) * power, 0.0);
    vec3 p = vec3(at.x, 0.1, at.y) + away * 0.5 + side * 0.3 + v * t - vec3(0.0, 4.9 * t * t, 0.0);   // 初速と重力だけで決まる、放物線
    v.y -= 9.8 * t;
    vec2 along = normalize((mat3(viewMatrix) * v).xy + vec2(0.0, 1e-3));                 // 水滴は、進む向きへ伸びて見える
    vec2 grow = vMist > 0.5 ? vec2(mix(0.4, 2.1, age) * (0.6 + 0.8 * seed.z)) : vec2(0.022 + 0.035 * seed.y, 0.08 + 0.035 * length(v));
    vAt = position.xy; vSeed = seed.x * 9.0 + seed.y;
    vThin = (1.0 - age) * smoothstep(0.0, 0.08, age) * smoothstep(0.05, 0.5, power) * smoothstep(-0.6, 0.3, p.y);
    vec4 view = viewMatrix * vec4(p, 1.0);
    view.xy += vec2(along.y, -along.x) * position.x * grow.x + along * position.y * grow.y;   // 板の向きは、いつも画面の正面
    gl_Position = projectionMatrix * view;
  }`;

const fragmentShader = /* glsl */ `
  precision highp sampler2D; precision highp sampler3D;
  uniform sampler2D tPano; uniform sampler3D tNoise; uniform vec3 uSunColor; uniform float uSunPower;
  in vec2 vAt; in float vThin, vSeed, vMist; out vec4 o;
  void main() {
    float r = length(vAt), grain = texture(tNoise, vec3(vAt * 0.3 + vSeed, vSeed)).g;
    float mist = exp(-r * r * 3.5) * (0.5 + grain) * 0.13;
    float cover = (vMist > 0.5 ? mist * (1.0 - smoothstep(0.75, 1.0, r)) : (1.0 - smoothstep(0.1, 1.0, r)) * 0.75) * vThin;
    if (cover < 0.003) discard;
    vec3 sky = textureLod(tPano, vec2(0.5, 0.55), 8.0).rgb * uSunPower;
    o = vec4((sky * 1.05 + uSunColor * 0.03) * cover, cover);
    #define gl_FragColor o
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export default function Spray() {
  const { sky, wind, modest } = useWorld();
  const { shape, mist, strong } = useMemo(() => {
    const each = modest ? 130 : 320, count = SPOTS * each, at = new Float32Array(count * 4), seed = new Float32Array(count * 4);
    const random = (i: number) => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };
    for (let spot = 0; spot < SPOTS; spot++) {
      const a = (spot + 0.8 * random(spot + 3)) / SPOTS * 2 * Math.PI, { x, z } = shoreAt(a);
      for (let i = 0; i < each; i++) {
        const k = spot * each + i;
        at.set([x, z, Math.cos(a), Math.sin(a)], k * 4);
        seed.set([random(k + 0.3), random(k + 0.7), random(k + 1.1) ** 1.5, random(spot + 31)], k * 4);   // 4つ目は、場所ごとに同じ値
      }
    }
    const board = new THREE.PlaneGeometry(2, 2), shape = new THREE.InstancedBufferGeometry();
    shape.index = board.index;
    shape.setAttribute("position", board.attributes.position);
    shape.setAttribute("at", new THREE.InstancedBufferAttribute(at, 4));
    shape.setAttribute("seed", new THREE.InstancedBufferAttribute(seed, 4));
    const strong = { value: 1 };
    const mist = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, uniforms: { ...sky.uniforms, uStrong: strong }, vertexShader, fragmentShader,
      transparent: true, depthWrite: false, premultipliedAlpha: true,
    });
    return { shape, mist, strong };
  }, [sky, modest]);

  useEffect(() => () => { shape.dispose(); mist.dispose(); }, [shape, mist]);
  useFrame(() => { strong.value = THREE.MathUtils.clamp(0.35 + wind * 0.07, 0.4, 1.4); });

  return <mesh geometry={shape} material={mist} frustumCulled={false} renderOrder={20} />;
}

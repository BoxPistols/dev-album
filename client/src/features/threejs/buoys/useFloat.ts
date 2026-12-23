// 浮かべる：決めた場所の波の高さと傾きを、GPUから読み戻す
import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { drawPass, makePass } from "../island/passes";
import { useWorld } from "../island/World";
import { waveGlsl } from "../island/waves";

const PROBE = /* glsl */ `
  uniform sampler2D tPlaces; uniform float uSize; in vec2 vUv; out vec4 o;
  void main() {
    vec2 p = texelFetch(tPlaces, ivec2(gl_FragCoord.xy), 0).xy, q = p;
    for (int i = 0; i < 3; i++) q = p - waveAt(q, uSize).xz;   // 波は横にもずれるので、ずれてこの場所へ来る点を探す
    vec2 slope = textureLod(tSlope0, q / uPatch.x, lodFor(uSize, uPatch.x)).xy
               + textureLod(tSlope1, q / uPatch.y, lodFor(uSize, uPatch.y)).xy;
    o = vec4(waveAt(q, uSize).y, slope, 1.0);
  }`;

export interface Afloat { y: number; slopeX: number; slopeZ: number }

/** 場所(x, z)ごとに、水面の高さと傾きを返す。sizeは浮く物の大きさ（m）で、それより細かい波は無視する */
export function useFloat(places: readonly (readonly [x: number, z: number])[], size: number): Afloat[] {
  const gl = useThree((state) => state.gl);
  const { waves } = useWorld();
  const made = useMemo(() => {
    const count = places.length, at = new Float32Array(places.flatMap(([x, z]) => [x, z, 0, 0]));
    const table = new THREE.DataTexture(at, count, 1, THREE.RGBAFormat, THREE.FloatType);
    table.needsUpdate = true;
    return {
      table, target: new THREE.WebGLRenderTarget(count, 1, { type: THREE.FloatType, depthBuffer: false }),
      pass: makePass(waveGlsl(waves.n) + PROBE, { ...waves.uniforms, tPlaces: { value: table }, uSize: { value: size } }),
      read: new Float32Array(count * 4), waiting: false,
      afloat: places.map((): Afloat => ({ y: 0, slopeX: 0, slopeZ: 0 })),
    };
  }, [places, size, waves]);
  useEffect(() => () => [made.table, made.target, made.pass].forEach((item) => item.dispose()), [made]);

  useFrame((_, delta) => {
    const { afloat, read, target, pass } = made;
    if (!made.waiting && waves.uniforms.tDisp0.value) {
      made.waiting = true;                                       // 結果を待たずに描き続け、届いたら次を頼む
      drawPass(gl, pass, target);
      // 読めなかったとき（ページを離れて、GPUの側が先に片付いたときなど）は、前の高さのまま浮かべておく
      const done = () => { made.waiting = false; };
      gl.readRenderTargetPixelsAsync(target, 0, 0, places.length, 1, read).then(done, done);
    }
    const follow = 1 - Math.exp(-Math.min(delta, 0.1) * 5);      // 重さがあるので、波より少し遅れて動く
    afloat.forEach((one, i) => {
      one.y += (read[i * 4] - one.y) * follow;
      one.slopeX += (read[i * 4 + 1] - one.slopeX) * follow;
      one.slopeZ += (read[i * 4 + 2] - one.slopeZ) * follow;
    });
  });
  return made.afloat;
}

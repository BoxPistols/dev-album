import { Environment, Lightformer } from "@react-three/drei";
import { BackSide } from "three";

/** 撮影スタジオ。面で光る板で、模型を囲む。左を大きく明るく、右は細くして、面の向きの違いを見せる */
export function Studio() {
  return (
    <Environment resolution={512}>
      <color attach="background" args={["#454240"]} />
      <Lightformer intensity={2.4} position={[0, 7, 1]} target={[0, 0, 0]} scale={[8, 6]} />
      <Lightformer intensity={7} color="#fff1dd" position={[-7, 2.8, 4]} target={[0, 0.8, 0]} scale={[4, 7]} />
      <Lightformer intensity={3} color="#dfeaff" position={[7, 2.5, 0]} target={[0, 0.8, 0]} scale={[1.6, 7]} />
      <Lightformer intensity={1.6} position={[-1, 1.6, 9]} target={[0, 0.8, 0]} scale={[12, 3.6]} />
    </Environment>
  );
}

const RAY = /* glsl */ `
  varying vec3 vRay;
  void main() { vRay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const DUSK = /* glsl */ `
  varying vec3 vRay;
  void main() {
    vec3 ray = normalize(vRay);
    float up = abs(ray.y), west = 0.5 + 0.5 * dot(normalize(ray.xz + 1e-5), vec2(-0.75, -0.66));
    vec3 sky = mix(vec3(0.16, 0.13, 0.20), vec3(0.025, 0.05, 0.13), pow(up, 0.5));
    sky += vec3(1.0, 0.40, 0.17) * pow(west, 5.0) * exp(-6.0 * up);        // 沈んだ太陽の側だけ、水平線の近くが赤い
    gl_FragColor = vec4(sky * mix(1.0, 0.12, smoothstep(0.0, 0.5, -ray.y)), 1.0);
  }`;

/** 夕暮れの空。水平線の近くだけが赤い空を球の内側に描き、背景にも使う */
export function Dusk() {
  return (
    <Environment background resolution={512}>
      <mesh scale={50}>
        <sphereGeometry args={[1, 64, 32]} />
        <shaderMaterial side={BackSide} vertexShader={RAY} fragmentShader={DUSK} />
      </mesh>
    </Environment>
  );
}

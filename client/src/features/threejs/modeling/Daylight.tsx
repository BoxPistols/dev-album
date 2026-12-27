import { useState } from "react";
import { Environment, Lightformer } from "@react-three/drei";
import { Object3D } from "three";

interface DaylightProps {
  /** 影を落とす範囲（centerからの距離、m） */
  reach?: number;
  center?: readonly [x: number, y: number, z: number];
  /** かすみ始める距離と、見えなくなる距離 */
  fog?: readonly [near: number, far: number];
}

/** 屋外の光と空 */
export default function Daylight({ reach = 14, center: [x, y, z] = [0, 0, 0], fog = [34, 70] }: DaylightProps) {
  const [aim] = useState(() => new Object3D());
  const far = reach / 14;
  return (
    <>
      <color attach="background" args={["#c9d3da"]} />
      <Environment resolution={256}>
        <color attach="background" args={["#a9b4bd"]} />
        <Lightformer color="#5b6156" position={[0, -6, 0]} target={[0, 0, 0]} scale={[60, 60]} />
        <Lightformer intensity={2.4} position={[0, 12, 2]} target={[0, 0, 0]} scale={[24, 16]} />
        <Lightformer intensity={3} color="#ffe9cf" position={[-12, 5, 8]} target={[0, 0, 0]} scale={[8, 14]} />
      </Environment>
      <primitive object={aim} position={[x, y, z]} />
      <directionalLight
        target={aim} position={[x - 12 * far, y + 18 * far, z + 14 * far]} intensity={2.6} color="#fff2e0"
        castShadow shadow-mapSize={2048} shadow-radius={5} shadow-bias={-0.0004} shadow-normalBias={0.03 * far}
        shadow-camera-left={-reach} shadow-camera-right={reach} shadow-camera-top={reach} shadow-camera-bottom={-reach} shadow-camera-far={60 * far}
      />
      <fog attach="fog" args={["#c9d3da", ...fog]} />
    </>
  );
}

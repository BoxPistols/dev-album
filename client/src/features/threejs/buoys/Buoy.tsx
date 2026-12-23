// 航路の浮き。赤は円すい、緑は筒の目印を付ける。色が分からなくても、形で見分けられる
import { useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useCursor } from "@react-three/drei";
import * as THREE from "three";
import { exposureFor } from "../island/sky";
import { useWorld } from "../island/World";
import type { Kit } from "./kit";
import { LAMP_AT } from "./shapes";
import type { Afloat } from "./useFloat";

export const LIGHT = { red: "#ff2d18", green: "#1dff8a" };

interface BuoyProps {
  position: readonly [x: number, z: number];
  kind: "red" | "green";
  lit: boolean;
  /** 形と材質。すべての浮きで同じ物を使う */
  kit: Kit;
  /** この場所の、水面の高さと傾き。描くたびに書き換わる */
  afloat: Afloat;
  onToggle: () => void;
}

export default function Buoy({ position: [x, z], kind, lit, kit, afloat, onToggle }: BuoyProps) {
  const body = useRef<THREE.Group>(null), light = useRef<THREE.PointLight>(null);
  const core = useRef<THREE.MeshStandardMaterial>(null), glass = useRef<THREE.MeshStandardMaterial>(null);
  const [pointed, setPointed] = useState(false);
  const { time, weather } = useWorld(), bright = Math.sqrt(exposureFor(weather.sun));
  useCursor(pointed);                                        // 押せる物だと分かるように、カーソルを指の形にする

  useFrame(() => {
    if (!body.current || !core.current || !glass.current || !light.current) return;
    body.current.position.y = afloat.y;                      // 水面と同じ高さに置き、傾きに合わせて倒す
    body.current.rotation.set(-afloat.slopeZ * 0.8, x + 0.12 * Math.sin(time.value * 0.21 + x), afloat.slopeX * 0.8, "XZY");
    const beat = Math.max(0, Math.sin(time.value * 2.1 + x)) ** 2;      // 約3秒に1回、明るくなる
    const power = lit ? 0.35 + 0.65 * beat : 0;
    core.current.emissiveIntensity = 26 * power * bright;
    glass.current.emissiveIntensity = 0.75 * power * bright;
    light.current.intensity = 7 * power * bright;
  });

  const toggle = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();                                 // 奥の浮きまで一緒に押されないようにする
    if (event.delta < 5) onToggle();                         // 視点を回すために引きずったときは、押したことにしない
  };

  return (
    <group position={[x, 0, z]}>
      <group ref={body} onClick={toggle} onPointerOver={() => setPointed(true)} onPointerOut={() => setPointed(false)}>
        <mesh geometry={kit.hull} material={kit[kind].hull} castShadow receiveShadow />
        <mesh geometry={kit.fender} material={kit.rubber} castShadow receiveShadow />
        <mesh geometry={kit.frame} material={kit.steel} castShadow receiveShadow />
        <mesh geometry={kit.fitting} material={kit.dark} castShadow receiveShadow />
        <mesh geometry={kit.panel} material={kit.solar} />
        <mesh geometry={kind === "red" ? kit.cone : kit.can} material={kit[kind].mark} castShadow receiveShadow />
        <mesh position-y={LAMP_AT}>
          <capsuleGeometry args={[0.035, 0.1, 8, 16]} />
          <meshStandardMaterial ref={core} color="#f4ece0" emissive={LIGHT[kind]} />
        </mesh>
        <mesh geometry={kit.lens} position-y={LAMP_AT}>
          <meshStandardMaterial
            ref={glass} color={kind === "red" ? "#8a1a10" : "#12704a"} emissive={LIGHT[kind]}
            roughness={0.1} transparent opacity={0.55}
          />
        </mesh>
        <pointLight ref={light} position-y={LAMP_AT + 0.35} color={LIGHT[kind]} distance={16} />
      </group>
    </group>
  );
}

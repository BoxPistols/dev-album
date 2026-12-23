// 水面に映る物をまとめる。中の部品がそろったら、水ぎわの形を測る
import { useEffect, useRef, type ReactNode } from "react";
import { useThree } from "@react-three/fiber";
import type * as THREE from "three";
import { LAND_LAYER } from "./shore";
import { useWorld } from "./World";

/** afloatは、船や浮きのように、水に浮かぶ物か（まわりに浅瀬を作らない） */
export default function Land({ afloat = false, children }: { afloat?: boolean; children: ReactNode }) {
  const scene = useThree((state) => state.scene);
  const { shore } = useWorld();
  const group = useRef<THREE.Group>(null);
  useEffect(() => {
    group.current?.traverse((part) => part.layers.enable(LAND_LAYER));
    shore.measure(scene, afloat);
    return () => shore.clear();
  }, [scene, shore, afloat]);
  return <group ref={group}>{children}</group>;
}

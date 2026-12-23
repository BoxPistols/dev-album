// 水面に映る物をまとめる。中の部品がそろったら、水ぎわの形を測る
import { useEffect, useRef, type ReactNode } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { LAND_LAYER, SOLID_LAYER } from "./shore";
import { useWorld } from "./World";

interface LandProps {
  /** 船や浮きのように、水に浮かぶ物か（まわりに浅瀬を作らない） */
  afloat?: boolean;
  /** 中の物が増えたり減ったりしたら変える値。変わると、水ぎわの形を測り直す */
  revision?: number;
  children: ReactNode;
}

export default function Land({ afloat = false, revision = 0, children }: LandProps) {
  const scene = useThree((state) => state.scene);
  const { shore } = useWorld();
  const group = useRef<THREE.Group>(null);
  useEffect(() => {
    group.current?.traverse((part) => {
      part.layers.enable(LAND_LAYER);
      if (part instanceof THREE.Mesh && !part.material.transparent) part.layers.enable(SOLID_LAYER);
    });
    shore.measure(scene, afloat);
    return () => shore.clear();
  }, [scene, shore, afloat, revision]);
  return <group ref={group}>{children}</group>;
}

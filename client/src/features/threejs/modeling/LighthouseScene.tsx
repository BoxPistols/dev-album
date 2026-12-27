import { useEffect, useMemo } from "react";
import { createPortal } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF } from "@react-three/drei";
import { DoubleSide, FrontSide, Mesh, MeshStandardMaterial } from "three";
import type { ModelName } from "./models";

export interface ViewOptions {
  /** 面の裏側も描く */
  doubleSided?: boolean;
  /** 面の網を出す */
  wireframe?: boolean;
  /** 塔の子に、1辺1mの箱を足す */
  box?: boolean;
}

/** GLBの灯台。読み込んだ物はページの中で使い回されるので、写しを作ってから材質を変える */
function Lighthouse({ model, doubleSided = false, wireframe = false, box = false }: ViewOptions & { model: ModelName }) {
  const { scene } = useGLTF(`/models/blender/${model}.glb`, false);     // falseは、Dracoの圧縮を使わない指定
  const { copy, materials } = useMemo(() => {
    const copy = scene.clone(true), materials: MeshStandardMaterial[] = [];
    copy.traverse((part) => {
      if (!(part instanceof Mesh) || !(part.material instanceof MeshStandardMaterial)) return;
      part.castShadow = part.receiveShadow = true;
      part.material = part.material.clone();
      materials.push(part.material);
    });
    return { copy, materials };
  }, [scene]);

  useEffect(() => {
    for (const material of materials) {
      material.side = doubleSided ? DoubleSide : FrontSide;
      material.wireframe = wireframe;
      material.needsUpdate = true;
    }
  }, [materials, doubleSided, wireframe]);
  useEffect(() => () => materials.forEach((material) => material.dispose()), [materials]);

  const tower = copy.getObjectByName("Tower");
  return (
    <>
      <primitive object={copy} />
      {box && tower && createPortal(
        <mesh position={[4, 0.5, 0]} castShadow>
          <boxGeometry />
          <meshStandardMaterial color="#2563eb" roughness={0.6} />
        </mesh>,
        tower,
      )}
    </>
  );
}

/** 屋外の台に置いた灯台。大きさの目安に、身長1.7mの人形を横に立てる */
export default function LighthouseScene(props: ViewOptions & { model: ModelName }) {
  return (
    <>
      <color attach="background" args={["#c9d3da"]} />
      <Environment resolution={256}>
        <color attach="background" args={["#a9b4bd"]} />
        <Lightformer color="#5b6156" position={[0, -6, 0]} target={[0, 0, 0]} scale={[60, 60]} />
        <Lightformer intensity={2.4} position={[0, 12, 2]} target={[0, 0, 0]} scale={[24, 16]} />
        <Lightformer intensity={3} color="#ffe9cf" position={[-12, 5, 8]} target={[0, 0, 0]} scale={[8, 14]} />
      </Environment>
      <directionalLight
        position={[-12, 18, 14]} intensity={2.6} color="#fff2e0"
        castShadow shadow-mapSize={2048} shadow-radius={5} shadow-bias={-0.0004} shadow-normalBias={0.03}
        shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-camera-far={60}
      />
      <Lighthouse key={props.model} {...props} />
      <mesh position={[-4, 0.85, 1.6]} castShadow>
        <capsuleGeometry args={[0.2, 1.3, 8, 20]} />
        <meshStandardMaterial color="#e2761b" roughness={0.8} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.01} receiveShadow>
        <circleGeometry args={[70, 64]} />
        <meshStandardMaterial color="#8d9a86" roughness={1} />
      </mesh>
      <fog attach="fog" args={["#c9d3da", 34, 70]} />
    </>
  );
}

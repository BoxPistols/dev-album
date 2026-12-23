import { useEffect, type ReactNode } from "react";
import { createPortal } from "@react-three/fiber";
import { Html, useAnimations, useGLTF } from "@react-three/drei";
import { MathUtils, Mesh, MeshStandardMaterial, type Object3D } from "three";

const FILE = "/models/keeper-house.glb";

/** 札を付ける部品（模型のファイルの中での名前）と、部品の中心からの高さ */
const LABELS: [part: string, label: string, height: number][] = [
  ["Weathervane", "風見", 0.34], ["Lantern", "吊り灯", -0.3], ["Lifebuoy", "救命浮き輪", 0.24],
];

const LABEL_STYLE = "whitespace-nowrap rounded border border-border bg-card px-2 py-0.5 text-xs text-foreground";

/** 模型の部品の子にする。部品が動けば、一緒に動く */
function AttachTo({ part, children }: { part: Object3D; children: ReactNode }) {
  return createPortal(children, part);
}

interface HouseProps {
  moving: boolean;
  /** 窓と吊り灯を明るくする */
  evening: boolean;
  /** 部品の名前の札を出す */
  labels: boolean;
}

/** 灯台守の家。模型のファイルを読み込み、影・動き・明かり・札を付ける */
export default function House({ moving, evening, labels }: HouseProps) {
  const { scene, nodes, materials, animations } = useGLTF(FILE, false);      // falseは、Dracoの圧縮を使わない指定
  const { actions, mixer } = useAnimations(animations, scene);

  useEffect(() => {
    scene.traverse((part) => {
      if (part instanceof Mesh) part.castShadow = part.receiveShadow = part.name !== "Glass";
    });
  }, [scene]);

  // 風見と吊り灯の動きは、ファイルの中に入っている。名前を付けて保存した動きを、そのまま再生する
  useEffect(() => {
    for (const action of Object.values(actions)) action?.play();
  }, [actions]);
  useEffect(() => {
    mixer.timeScale = moving ? 1 : 0;
  }, [mixer, moving]);

  // 夕方は、窓の中と吊り灯を明るくする。材質も、名前で取り出せる
  useEffect(() => {
    const { pane, lamp } = materials;
    if (!(pane instanceof MeshStandardMaterial && lamp instanceof MeshStandardMaterial)) return;
    pane.emissive.set("#ffa552");
    pane.emissiveIntensity = evening ? 0.9 : 0;
    lamp.emissiveIntensity = evening ? 14 : 2;
  }, [materials, evening]);

  return (
    <>
      {/* 読み込んだ模型は、同じURLを使う場面の間で使い回される。向きは、模型ではなく外側のgroupに付ける */}
      <group rotation-y={MathUtils.degToRad(-24)}>
        <primitive object={scene} />
      </group>
      <AttachTo part={nodes.Lantern}>
        <pointLight position={[0, -0.05, 0.1]} intensity={evening ? 1.4 : 0} distance={5} color="#ffb066" />
      </AttachTo>
      {labels && LABELS.map(([part, label, height]) => (
        <AttachTo key={part} part={nodes[part]}>
          <Html position-y={height} center className={LABEL_STYLE}>{label}</Html>
        </AttachTo>
      ))}
    </>
  );
}
